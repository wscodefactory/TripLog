import { getDrivingCandidates, getDrivingRoutes } from "../services/drivingService.js";
import { validateRoutePoints } from "../utils/validateCoordinates.js";

export async function lookupDrivingRoutes(req, res) {
    const { start, end, priority = "DISTANCE" } = req.body ?? {};

    const coordinateError = validateRoutePoints(start, end);
    if (coordinateError) {
        return res.status(400).json({ message: coordinateError });
    }

    if (!["DISTANCE", "TIME", "COMPARE"].includes(priority)) {
        return res.status(400).json({
            message: "최단거리 또는 최소시간을 선택해 주세요.",
        });
    }

    try {
        // 기존 단일 기준 요청은 getDrivingRoutes로 처리해요.
        const routes = priority === "COMPARE"
            ? await getDrivingCandidates(start, end)
            : await getDrivingRoutes(start, end, priority);
        return res.json({ routes });
    } catch (error) {
        console.error("차량 경로 조회 오류:", error);
        return res.status(502).json({
            message: "차량 경로를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.",
        });
    }
}
