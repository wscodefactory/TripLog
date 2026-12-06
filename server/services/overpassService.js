import { validateCoordinates } from "../utils/validateCoordinates.js";

const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
];
const padding = 0.003;
let lastRequest;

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

    if (lastRequest?.bounds === bounds) return lastRequest.promise;

    const promise = fetchWalkways(bounds).catch((error) => {
        if (lastRequest?.promise === promise) lastRequest = undefined;
        throw error;
    });

    lastRequest = { bounds, promise };
    return promise;
}

async function fetchWalkways(bounds) {
    const query = `
        [out:json][timeout:25];
        way["highway"~"^(footway|pedestrian|steps|residential|path|living_street|unclassified|service)$"]
        ["area"!="yes"]["motorroad"!="yes"]
        ["access"!~"^(no|private|customers|delivery|permit|destination|agricultural|forestry)$"]
        ["foot"!~"^(no|private|use_sidepath|customers|permit|destination)$"]
        ["service"!~"^(driveway|parking_aisle|drive-through|emergency_access)$"]
        (${bounds});
        out body geom;
    `;

    for (const endpoint of endpoints) {
        let response;
        try {
            response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    "User-Agent": "TripLog-CourseProject/1.0",
                    Accept: "application/json",
                },
                body: new URLSearchParams({ data: query }),
                signal: AbortSignal.timeout(30000),
            });

            if (response.ok) {
                const data = await response.json();
                if (data.remark || !Array.isArray(data.elements)) {
                    throw new Error(data.remark ?? "보행로 응답을 읽을 수 없어요.");
                }
                return data.elements;
            }
        } catch (error) {
            console.warn(`보행로 조회 실패 (${new URL(endpoint).hostname}):`, error.message);
            continue;
        }

        const error = new Error(`보행로 조회 실패 (${new URL(endpoint).hostname}, HTTP ${response.status})`);
        if (response.status < 500 && ![408, 429].includes(response.status)) throw error;
        console.warn(error.message);
    }
    throw new Error("보행로 제공 서버에서 데이터를 받지 못했어요.");
}
