import { validateCoordinates } from "../utils/validateCoordinates.js";

const asiaEndpoint = "https://ovp.dresel.systems/api-as/interpreter";
const globalEndpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
];
const padding = 0.003;
const cacheLifetimeMs = 15 * 60 * 1000;
const cachedAreas = new Map();
const pendingAreas = new Map();

export class WalkwayProviderError extends Error {}

export function getWalkwaysBetween(start, end) {

    for (const point of [start, end]) {
        if (point?.latitude == null || point?.longitude == null) {
            throw new Error("출발지와 도착지의 위치를 모두 선택해 주세요.");
        }

        const error = validateCoordinates(point.latitude, point.longitude);
        if (error) throw new Error(error);
    }

    const south = Math.max(-90, Math.min(start.latitude, end.latitude) - padding);
    const west = Math.max(-180, Math.min(start.longitude, end.longitude) - padding);
    const north = Math.min(90, Math.max(start.latitude, end.latitude) + padding);
    const east = Math.min(180, Math.max(start.longitude, end.longitude) + padding);
    const bounds = [south, west, north, east].join(",");

    const cached = cachedAreas.get(bounds);
    if (cached && cached.expires > Date.now()) return Promise.resolve(cached.ways);
    if (pendingAreas.has(bounds)) return pendingAreas.get(bounds);

    const inKorea = south >= 32 && north <= 39.5 && west >= 124 && east <= 132.5;
    const endpoints = inKorea ? [asiaEndpoint, ...globalEndpoints] : globalEndpoints;
    const promise = fetchWalkways(bounds, endpoints).then(ways => {
        cachedAreas.delete(bounds);
        if (cachedAreas.size >= 8) cachedAreas.delete(cachedAreas.keys().next().value);
        cachedAreas.set(bounds, { ways, expires: Date.now() + cacheLifetimeMs });
        return ways;
    }).finally(() => pendingAreas.delete(bounds));
    pendingAreas.set(bounds, promise);
    return promise;
}

async function fetchWalkways(bounds, endpoints) {
    const query = `
        [out:json][timeout:8];
        way["highway"~"^(footway|pedestrian|steps|residential|path|living_street|unclassified|service)$"]
        ["area"!="yes"]["motorroad"!="yes"]
        ["access"!~"^(no|private|customers|delivery|permit|destination|agricultural|forestry)$"]
        ["foot"!~"^(no|private|use_sidepath|customers|permit|destination)$"]
        ["service"!~"^(driveway|parking_aisle|drive-through|emergency_access)$"]
        (${bounds});
        out body geom;
    `;

    const deadline = AbortSignal.timeout(16000);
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
