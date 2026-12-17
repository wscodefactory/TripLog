import { setTimeout as delay } from "node:timers/promises";
import { distanceMeters } from "../utils/distanceMeters.js";
import { validateCoordinates } from "../utils/validateCoordinates.js";

// 보행 프로필로 구성된 OSRM만 사용해요. 운영 환경에서는 전용 서버로 교체할 수 있어요.
const publicServer = "https://routing.openstreetmap.de/routed-foot";
const endpoint = (process.env.OSRM_FOOT_URL ?? publicServer).replace(/\/+$/, "");
let nextRequest = 0;
const pending = new Map();

function convertRoute(route, start, end) {
    const geometry = route?.geometry;
    if (geometry?.type !== "LineString" || !Array.isArray(geometry.coordinates)) return null;
    const points = [];
    let distance = 0;
    for (const pair of geometry.coordinates) {
        if (!Array.isArray(pair)) return null;
        const [lon, lat] = pair;
        if (lat == null || lon == null || validateCoordinates(lat, lon)) return null;
        const point = { lat, lon };
        if (points.length) {
            const step = distanceMeters(points.at(-1), point);
            if (!step) continue;
            distance += step;
        }
        points.push(point);
    }
    if (points.length < 2) return null;
    const startMeters = distanceMeters(start, points[0]);
    const endMeters = distanceMeters(end, points.at(-1));
    if (startMeters > 300 || endMeters > 300) return null;
    return {
        distance, points,
        nearbyAccess: { startMeters: Math.round(startMeters), endMeters: Math.round(endMeters) },
    };
}

export function readFootRoutes(data, start, end) {
    if (data?.code !== "Ok" || !Array.isArray(data.routes)) return null;
    const paths = data.routes.map(route => convertRoute(route, start, end)).filter(Boolean);
    const total = p => p.distance + p.nearbyAccess.startMeters + p.nearbyAccess.endMeters;
    paths.sort((a, b) => total(a) - total(b));
    if (!paths.length) return null;
    const [route, ...others] = paths;
    const alternatives = others.filter(other =>
        distanceMeters(route.points[0], other.points[0]) < 1 &&
        distanceMeters(route.points.at(-1), other.points.at(-1)) < 1
    );
    return {
        provider: "osrm-foot", count: 1 + alternatives.length,
        route, alternatives, nearbyAccess: route.nearbyAccess,
    };
}

async function requestRoute(key) {
    // https://routing.openstreetmap.de/about.html — 공개 서버는 초당 1건 이내.
    if (endpoint === publicServer) {
        const wait = Math.max(0, nextRequest - Date.now());
        if (wait > 3200) return null;
        nextRequest = Date.now() + wait + 1050;
        if (wait) await delay(wait);
    }
    const params = "overview=full&geometries=geojson&alternatives=true&radiuses=300;300";
    const response = await fetch(endpoint + "/route/v1/foot/" + key + "?" + params, {
        headers: { "User-Agent": "TripLog-CourseProject/1.0", Accept: "application/json" },
        signal: AbortSignal.timeout(8500),
    });
    if (response.status === 400) return response.json();
    if (!response.ok) {
        await response.body?.cancel();
        return null;
    }
    return response.json();
}

export async function getFootRoute(start, end) {
    if (!endpoint) return null;
    // 장소명과 GPS 기록은 전송하지 않고 좌표도 소수점 네 자리로 줄여요.
    const key = [start, end].map(p => p.lon.toFixed(4) + "," + p.lat.toFixed(4)).join(";");
    if (!pending.has(key)) {
        pending.set(key, requestRoute(key).finally(() => pending.delete(key)));
    }
    try {
        const data = await pending.get(key);
        if (data?.code === "NoRoute" || data?.code === "NoSegment") {
            return { provider: "osrm-foot", route: null, count: 1, disconnected: data.code === "NoRoute" };
        }
        return readFootRoutes(data, start, end);
    } catch {
        return null;
    }
}
