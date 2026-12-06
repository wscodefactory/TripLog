import { distanceMeters } from "./distanceMeters.js";
import { findShortestPath } from "./findShortestPath.js";

// 역이나 큰 건물의 대표 좌표와 보행로 입구가 떨어져 있을 수 있어요.
const searchRadiusMeters = 150;
const maxCandidates = 8;

function nearbyNodes(point, coordinates) {
    const candidates = [];
    for (const [id, coordinate] of Object.entries(coordinates)) {
        const distance = distanceMeters(point, coordinate);
        if (distance <= searchRadiusMeters) candidates.push({ id, distance });
    }
    return candidates.sort((a, b) => a.distance - b.distance).slice(0, maxCandidates);
}

function reachableFrom(graph, startId) {
    const visited = new Set([startId]);
    const queue = [startId];
    for (let i = 0; i < queue.length; i++) {
        for (const { to } of graph[queue[i]]) {
            if (visited.has(to)) continue;
            visited.add(to);
            queue.push(to);
        }
    }
    return visited;
}

export function findWalkingConnection(graph, coordinates, start, end) {
    const origin = { lat: start.latitude, lon: start.longitude };
    const destination = { lat: end.latitude, lon: end.longitude };
    const starts = nearbyNodes(origin, coordinates);
    const ends = nearbyNodes(destination, coordinates);
    const startId = starts[0]?.id ?? null;
    const endId = ends[0]?.id ?? null;
    const missing = { startId, endId, route: null };

    if (startId === null || endId === null) return missing;

    const separation = distanceMeters(origin, destination);
    if (startId !== endId || separation < 1) {
        const route = findShortestPath(graph, startId, endId);
        if (route) return { startId, endId, route };
    }

    // 실제로 걸어갈 수 있는 조합 중 두 장소에서 가장 덜 벗어나는 지점을 골라요.
    let best = null;
    let smallestOffset = separation;
    for (const from of starts) {
        if (from.distance + ends[0].distance >= smallestOffset) break;
        const reachable = reachableFrom(graph, from.id);
        for (const to of ends) {
            const offset = from.distance + to.distance;
            if (offset >= smallestOffset) break;
            if (from.id === to.id || !reachable.has(to.id)) continue;
            smallestOffset = offset;
            best = { from, to };
            break;
        }
    }
    if (!best) return missing;
    return {
        startId: best.from.id,
        endId: best.to.id,
        route: findShortestPath(graph, best.from.id, best.to.id),
        nearbyAccess: {
            startMeters: Math.round(best.from.distance),
            endMeters: Math.round(best.to.distance),
        },
    };
}
