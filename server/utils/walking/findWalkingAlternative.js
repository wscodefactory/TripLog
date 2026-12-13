import { findShortestPath } from "./findShortestPath.js";

export function findWalkingAlternative(graph, shortest) {
    const path = shortest.path;
    if (path.length < 2) return null;

    // 이미 안내한 길은 탐색할 때만 1.5배로 계산해 다른 보행로를 우선 살펴봐요.
    const nextOnPath = new Map();
    for (let i = 1; i < path.length; i++) {
        nextOnPath.set(path[i - 1], path[i]);
    }
    const weightedGraph = { ...graph };
    for (const [from, to] of nextOnPath) {
        weightedGraph[from] = graph[from].map(edge =>
            edge.to === to ? { ...edge, distance: edge.distance * 1.5 } : edge
        );
    }

    const candidate = findShortestPath(weightedGraph, path[0], path[path.length - 1]);
    if (!candidate) return null;

    let distance = 0;
    let usesDifferentRoad = false;
    for (let i = 1; i < candidate.path.length; i++) {
        const from = candidate.path[i - 1];
        const to = candidate.path[i];
        if (nextOnPath.get(from) !== to) usesDifferentRoad = true;
        // 목록의 거리와 예상 시간은 원래 보행로 길이로 계산해요.
        const road = graph[from].find(edge => edge.to === to);
        distance += road.distance;
    }
    return usesDifferentRoad ? { path: candidate.path, distance } : null;
}
