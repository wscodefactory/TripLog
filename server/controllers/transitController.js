import { getTransitRoutes } from "../services/transitService.js";
import { sortTransitRoutes } from "../utils/sortTransitRoutes.js";
import { validateRoutePoints } from "../utils/validateCoordinates.js";

export async function lookupTransitRoutes(req, res) {
    const { start, end } = req.body ?? {};

    const coordinateError = validateRoutePoints(start, end);
    if (coordinateError) {
        return res.status(400).json({ message: coordinateError });
    }

    try {
        const routes = await getTransitRoutes(start, end);
        return res.json({ routes: sortTransitRoutes(routes, "distance") });
    } catch (error) {
        console.error("대중교통 조회 오류:", error);
        return res.status(502).json({
            message: "대중교통 경로를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.",
        });
    }
}