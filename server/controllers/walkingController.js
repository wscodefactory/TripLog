import { getWalkwaysBetween, WalkwayProviderError } from "../services/overpassService.js";
import { validateRoutePoints } from "../utils/validateCoordinates.js";
import { buildWalkingGraph } from "../utils/buildWalkingGraph.js";
import { findWalkingConnection } from "../utils/findWalkingConnection.js";
import { findWalkingAlternative } from "../utils/findWalkingAlternative.js";

export async function lookupWalkways(req, res) {
    const { start, end } = req.body ?? {};
    const coordinateError = validateRoutePoints(start, end);
    if (coordinateError) return res.status(400).json({ message: coordinateError });

    try {
        const ways = await getWalkwaysBetween(start, end);
        const { graph, coordinates } = buildWalkingGraph(ways);
        const { startId, endId, route, nearbyAccess } = findWalkingConnection(graph, coordinates, start, end);
        const alternative = route && findWalkingAlternative(graph, route);

        function withMapPoints(path) {
            return { ...path, points: path.path.map(id => coordinates[id]) };
        }

        return res.json({
            count: ways.length,
            nodeCount: Object.keys(graph).length,
            startId,
            endId,
            nearbyAccess,
            route: route && withMapPoints(route),
            alternatives: alternative ? [withMapPoints(alternative)] : [],
        });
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
