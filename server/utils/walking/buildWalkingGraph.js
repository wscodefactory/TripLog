import { distanceMeters } from "../distanceMeters.js";

function hasCoordinates(point) {
    return Number.isFinite(point?.lat) && Number.isFinite(point?.lon);
}

export function buildWalkingGraph(ways) {
    const graph = Object.create(null);
    const coordinates = Object.create(null);

    for (const { nodes, geometry, tags, approximate } of ways) {
        if (!Array.isArray(nodes) || !Array.isArray(geometry)) continue;
        if (nodes.length !== geometry.length) continue;

        const direction = tags?.["oneway:foot"];
        const forward = direction !== "-1" && tags?.["foot:forward"] !== "no";
        const backward = !["yes", "1", "true"].includes(direction)
            && tags?.["foot:backward"] !== "no";

        if (!forward && !backward) continue;

        for (let i = 1; i < nodes.length; i++) {
            const from = geometry[i - 1];
            const to = geometry[i];
            if (!hasCoordinates(from) || !hasCoordinates(to)) continue;

            const fromId = String(nodes[i - 1]);
            const toId = String(nodes[i]);
            if (fromId === toId) continue;

            const distance = distanceMeters(from, to);

            coordinates[fromId] = from;
            coordinates[toId] = to;

            graph[fromId] ??= [];
            graph[toId] ??= [];

            if (forward) graph[fromId].push({ to: toId, distance, approximate });
            if (backward) graph[toId].push({ to: fromId, distance, approximate });
        }
    }

    return { graph, coordinates };
}
