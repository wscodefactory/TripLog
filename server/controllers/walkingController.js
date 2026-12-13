import { getWalkwaysBetween, WalkwayProviderError } from "../services/overpassService.js";
import { validateRoutePoints } from "../utils/validateCoordinates.js";
import { buildWalkingGraph } from "../utils/walking/buildWalkingGraph.js";
import { findWalkingConnection } from "../utils/walking/findWalkingConnection.js";
import { findWalkingAlternative } from "../utils/walking/findWalkingAlternative.js";
import { getWalkingEntrances } from "../services/walkingEntrances.js";

async function lookupArea(start, end, entrances, expanded = false) {
    const ways = await getWalkwaysBetween(start, end, { expanded, entrances });
    const { graph, coordinates } = buildWalkingGraph(ways);
    const { startId, endId, route, nearbyAccess, entrance } = findWalkingConnection(graph, coordinates, start, end, entrances);
    const alternative = route && findWalkingAlternative(graph, route);

    function withMapPoints(path) {
        const points = path.path.map((id, index) => {
            const next = path.path[index + 1];
            return graph[id].some(edge => edge.to === next && edge.approximate)
                ? { ...coordinates[id], approximateNext: true } : coordinates[id];
        });
        return { ...path, points };
    }

    return {
        count: ways.length,
        nodeCount: Object.keys(graph).length,
        startId,
        endId,
        nearbyAccess,
        entrance,
        route: route && withMapPoints(route),
        alternatives: alternative ? [withMapPoints(alternative)] : [],
    };
}

export async function lookupWalkways(req, res) {
    const { start, end } = req.body ?? {};
    const coordinateError = validateRoutePoints(start, end);
    if (coordinateError) return res.status(400).json({ message: coordinateError });

    try {
        const entrances = await getWalkingEntrances(end);
        let result = await lookupArea(start, end, entrances);
        if (result.startId !== null && result.endId !== null && !result.route) {
            result = await lookupArea(start, end, entrances, true);
        }
        return res.json(result);
    } catch (error) {
        console.error("보행로 조회 오류:", error);
        if (error instanceof WalkwayProviderError) {
            return res.status(503).json({ message: error.message });
        }
        return res.status(502).json({
            message: "도보 경로를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.",
        });
    }
}
