import { distanceMeters } from "../distanceMeters.js";

const searchRadiusMeters = 150;

function longitudeDelta(degrees) {
    if (degrees > 180) return degrees - 360;
    if (degrees < -180) return degrees + 360;
    return degrees;
}

function projectOntoSegment(point, a, b) {
    // 짧은 보행로 선분을 동서·남북 축에 투영해 가장 가까운 위치를 구해요.
    const longitudeScale = Math.cos(point.lat * Math.PI / 180);
    const deltaLon = longitudeDelta(b.lon - a.lon);
    const dx = deltaLon * longitudeScale;
    const dy = b.lat - a.lat;
    const lengthSquared = dx * dx + dy * dy;
    const along = longitudeDelta(point.lon - a.lon) * longitudeScale * dx + (point.lat - a.lat) * dy;
    const fraction = lengthSquared ? Math.max(0, Math.min(1, along / lengthSquared)) : 0;
    const position = {
        lat: a.lat + fraction * dy,
        lon: longitudeDelta(a.lon + fraction * deltaLon),
    };
    return { fraction, position, distance: distanceMeters(point, position) };
}

function splitDirection(graph, stops) {
    const first = stops[0].id;
    const last = stops.at(-1).id;
    const edge = graph[first].find(edge => edge.to === last);
    if (!edge) return;

    graph[first] = graph[first].filter(edge => edge.to !== last);
    for (let i = 1; i < stops.length; i++) {
        const before = stops[i - 1];
        const after = stops[i];
        graph[before.id].push({
            to: after.id,
            distance: edge.distance * Math.abs(after.fraction - before.fraction),
        });
    }
}

export function snapWalkingEndpoints(graph, coordinates, endpoints) {
    const candidates = endpoints.map(() => new Map());
    const seen = new Set();
    const splits = [];

    for (const [from, edges] of Object.entries(graph)) {
        for (const { to, approximate } of edges) {
            if (approximate) continue; // 개략선 위의 차로나 건물에 출발·도착 지점을 붙이지 않아요.
            const key = from < to ? `${from}:${to}` : `${to}:${from}`;
            if (seen.has(key)) continue;
            seen.add(key);

            const stops = [{ id: from, fraction: 0 }, { id: to, fraction: 1 }];
            for (const [index, point] of endpoints.entries()) {
                if (point.radius === 0) continue;
                const { fraction, position, distance } = projectOntoSegment(point, coordinates[from], coordinates[to]);
                if (distance > (point.radius ?? searchRadiusMeters)) continue;

                let stop = stops.find(stop => Math.abs(stop.fraction - fraction) < 1e-10);
                if (!stop) {
                    stop = { id: `snap:${key}:${index}`, fraction };
                    stops.push(stop);
                    coordinates[stop.id] = position;
                }
                candidates[index].set(stop.id, { id: stop.id, distance });
            }
            if (stops.length > 2) splits.push(stops.sort((a, b) => a.fraction - b.fraction));
        }
    }

    // 원래 연결된 방향만 나눠서 일방통행과 입체 교차로의 연결 관계를 유지해요.
    for (const stops of splits) {
        for (const { id } of stops) graph[id] ??= [];
        splitDirection(graph, stops);
        splitDirection(graph, stops.toReversed());
    }
    return candidates.map(items => [...items.values()].sort((a, b) => a.distance - b.distance));
}
