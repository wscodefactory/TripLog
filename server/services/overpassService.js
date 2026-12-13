import { validateCoordinates } from "../utils/validateCoordinates.js";
import { stationPlazaQuery, withStationApproach } from "../data/seoulStationWalkway.js";

const asiaEndpoint = "https://ovp.dresel.systems/api-as/interpreter";
const globalEndpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
];
const defaultPadding = 0.003;
const expandedPadding = 0.008;
const cacheLifetimeMs = 15 * 60 * 1000;
const cachedAreas = new Map();
const pendingAreas = new Map();

export class WalkwayProviderError extends Error {}

export function getWalkwaysBetween(start, end, { expanded = false, entrances = [] } = {}) {

    for (const point of [start, end]) {
        if (point?.latitude == null || point?.longitude == null) {
            throw new Error("출발지와 도착지의 위치를 모두 선택해 주세요.");
        }

        const error = validateCoordinates(point.latitude, point.longitude);
        if (error) throw new Error(error);
    }

    const padding = expanded ? expandedPadding : defaultPadding;
    const points = [start, end, ...entrances];
    const latitudes = points.map(point => point.latitude);
    const longitudes = points.map(point => point.longitude);
    const south = Math.max(-90, Math.min(...latitudes) - padding);
    const west = Math.max(-180, Math.min(...longitudes) - padding);
    const north = Math.min(90, Math.max(...latitudes) + padding);
    const east = Math.min(180, Math.max(...longitudes) + padding);
    const bounds = [south, west, north, east].join(",");

    const cached = cachedAreas.get(bounds);
    if (cached && cached.expires > Date.now()) return Promise.resolve(cached.ways);
    if (pendingAreas.has(bounds)) return pendingAreas.get(bounds);

    const endpoints = endpointsFor(south, west, north, east);
    const plaza = stationPlazaQuery(south, west, north, east);
    const promise = fetchOverpassElements(walkwayQuery(bounds) + plaza, endpoints).then(elements => {
        const ways = withStationApproach(elements);
        cachedAreas.delete(bounds);
        if (cachedAreas.size >= 8) cachedAreas.delete(cachedAreas.keys().next().value);
        cachedAreas.set(bounds, { ways, expires: Date.now() + cacheLifetimeMs });
        return ways;
    }).finally(() => pendingAreas.delete(bounds));
    pendingAreas.set(bounds, promise);
    return promise;
}

function endpointsFor(south, west, north = south, east = west) {
    const inKorea = south >= 32 && north <= 39.5 && west >= 124 && east <= 132.5;
    return inKorea ? [asiaEndpoint, ...globalEndpoints] : globalEndpoints;
}

function walkwayQuery(bounds) {
    const restrictions = `
        ["area"!="yes"]["motorroad"!="yes"]
        ["access"!~"^(no|private|customers|delivery|permit|destination|agricultural|forestry)$"]
        ["foot"!~"^(no|private|use_sidepath|customers|permit|destination)$"]
        ["service"!~"^(driveway|parking_aisle|drive-through|emergency_access)$"]
        (${bounds})`;
    return `[out:json][timeout:8];(
        way["highway"~"^(footway|pedestrian|steps|residential|path|living_street|unclassified|service)$"]${restrictions};
        way["highway"="cycleway"]["foot"~"^(yes|designated|permissive)$"]${restrictions};
    );out body geom;`;
}

export async function getBuildingDoors({ name, latitude, longitude }) {
    // 좌표를 포함하는 동명의 건물 외곽에 붙은 출입구만 선택해요.
    const title = JSON.stringify(name);
    const article = JSON.stringify(`ko:${name}`);
    const query = `[out:json][timeout:4];is_in(${latitude},${longitude})->.here;
        (way(pivot.here)["building"];rel(pivot.here)["building"];)->.buildings;
        (nwr.buildings["name"=${title}];nwr.buildings["name:ko"=${title}];
         nwr.buildings["wikipedia"=${article}];)->.facility;
        (way.facility;way(r.facility:"outer"););
        node(w)["entrance"~"^(yes|main|secondary)$"]["access"!~"^(no|private|customers|permit|delivery|staff|destination|agricultural|forestry)$"]
            ["foot"!~"^(no|private|customers|permit|destination|use_sidepath)$"]["locked"!="yes"]["entrance:flow"!="exit"];out body;`;
    return fetchOverpassElements(query, endpointsFor(latitude, longitude), 5000);
}

async function fetchOverpassElements(query, endpoints, timeout = 16000) {
    const deadline = AbortSignal.timeout(timeout);
    for (const [index, endpoint] of endpoints.entries()) {
        if (deadline.aborted) break;
        try {
            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    "User-Agent": "TripLog-CourseProject/1.0",
                    Accept: "application/json",
                },
                body: new URLSearchParams({ data: query }),
                signal: AbortSignal.any([deadline, AbortSignal.timeout(index === 0 ? 9000 : 4500)]),
            });
            if (!response.ok || response.headers.get("content-type")?.includes("text/html")) {
                await response.body?.cancel();
                throw new Error(`HTTP ${response.status} · 보행로 데이터 없음`);
            }
            const data = await response.json();
            if (data.remark || !Array.isArray(data.elements)) {
                throw new Error(data.remark ?? "보행로 응답을 읽을 수 없어요.");
            }
            return data.elements;
        } catch (error) {
            console.warn(`보행로 조회 실패 (${new URL(endpoint).hostname}):`, error.message);
        }
    }
    throw new WalkwayProviderError("지도 제공 서버에서 보행로 데이터를 받지 못했어요. 잠시 후 다시 시도해 주세요.");
}
