import { distanceMeters } from "./distanceMeters.js";
import { findShortestPath } from "./findShortestPath.js";
import { snapWalkingEndpoints } from "./snapWalkingEndpoints.js";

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
    const [starts, ends] = snapWalkingEndpoints(graph, coordinates, [origin, destination]);
    const startId = starts[0]?.id ?? null;
    const endId = ends[0]?.id ?? null;
    const missing = { startId, endId, route: null };

    if (startId === null || endId === null) return missing;

    const separation = distanceMeters(origin, destination);
    // 실제로 걸어갈 수 있는 조합 중 두 장소에서 가장 덜 벗어나는 지점을 골라요.
    let best = null;
    const nearestOffset = starts[0].distance + ends[0].distance;
    let smallestOffset = Infinity;
    for (const from of starts) {
        const minimumOffset = from.distance + ends[0].distance;
        if (minimumOffset >= smallestOffset || (minimumOffset > nearestOffset && minimumOffset >= separation)) break;
        const reachable = reachableFrom(graph, from.id);
        for (const to of ends) {
            const offset = from.distance + to.distance;
            if (offset >= smallestOffset) break;
            // 대체 지점까지의 접근 거리만으로 두 장소 사이의 직선거리를 넘지 않게 해요.
            if (offset > nearestOffset && offset >= separation) break;
            if ((from.id === to.id && separation >= 1) || !reachable.has(to.id)) continue;
            smallestOffset = offset;
            best = { from, to };
            break;
        }
    }
    if (!best) return missing;
    const startMeters = Math.round(best.from.distance);
    const endMeters = Math.round(best.to.distance);
    return {
        startId: best.from.id,
        endId: best.to.id,
        route: findShortestPath(graph, best.from.id, best.to.id),
        nearbyAccess: startMeters || endMeters ? { startMeters, endMeters } : undefined,
    };
}
