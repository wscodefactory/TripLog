import { useState } from "react";
import { useRouteLookup } from "./useRouteLookup";
import type { RouteLookupProps } from "./RouteResults";
import DrivingRouteMap, { type DrivingSection } from "./DrivingRouteMap";

type DrivingRoute = {
    sections?: DrivingSection[];
    isShortest: boolean;
    isFastest: boolean;
    summary: {
        distance: number;
        duration: number;
    };
};

export default function DrivingRouteList({ start, end, onDurations }: RouteLookupProps) {
    const [routes, setRoutes] = useState<DrivingRoute[]>([]);
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
    const [message, setMessage] = useState("");
    const selectedRoute = selectedIndex === null ? undefined : routes[selectedIndex];

    function selectFirstBy(criterion: "distance" | "duration") {
        const sorted = [...routes].sort((a, b) => {
            const distance = a.summary.distance - b.summary.distance;
            const duration = a.summary.duration - b.summary.duration;
            if (criterion === "distance") return distance || duration;
            return duration || distance;
        });
        setRoutes(sorted);
        setSelectedIndex(0);
    }

    const { error, retry } = useRouteLookup(async () => {
        setRoutes([]);
        setSelectedIndex(null);
        setMessage("차량 경로를 찾고 있어요.");

        const response = await fetch("/api/driving/routes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            // 기존에는 누른 버튼에 따라 DISTANCE 또는 TIME으로 요청했어요.
            body: JSON.stringify({ start, end, priority: "COMPARE" }),
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message ?? "차량 경로를 불러오지 못했어요.");
        }

        const candidates: DrivingRoute[] = result.routes;
        setRoutes(candidates);
        onDurations(candidates.map(route => route.summary.duration));
        if (candidates.length > 0) setSelectedIndex(0);
        setMessage(
            candidates.length > 0
                ? `차량 경로 ${candidates.length}개`
                : "두 장소를 잇는 차량 경로가 없어요."
        );
    });

    return (
        <section aria-label="차량 경로">
            {/* <h3>차량 경로</h3> */}

            {/* 기존에는 각 버튼이 서버에 별도로 요청했어요.
            <button type="button" disabled={isLoading}
                onClick={() => handleLookup("DISTANCE")}>
                차량 최단거리
            </button>
            <button type="button" disabled={isLoading}
                onClick={() => handleLookup("TIME")}>
                차량 최소시간
            </button>
            */}
            {/* 기존 수동 조회 버튼
            <button type="button" disabled={isLoading} onClick={handleLookup}>
                {isLoading ? "조회 중…" : "차량 경로 찾기"}
            </button>
            */}

            <p role="status">{error ?? message}</p>
            {error !== null && <button type="button" onClick={retry}>다시 시도</button>}

            {routes.length > 0 && (
                <fieldset>
                    <legend>차량 경로 선택</legend>
                    {/* 기존에는 findIndex로 최단거리·최소시간 경로의 체크만 바꿨어요. */}
                    <button type="button" onClick={() => selectFirstBy("distance")}>
                        최단거리 선택
                    </button>
                    <button type="button" onClick={() => selectFirstBy("duration")}>
                        최소시간 선택
                    </button>
                    <ol>
                        {routes.map(({ summary, isShortest, isFastest }, index) => (
                            <li key={index}>
                                <label>
                                    <input type="radio" name="driving-route"
                                        checked={selectedIndex === index}
                                        onChange={() => setSelectedIndex(index)} />
                                    경로 {index + 1} · {(summary.distance / 1000).toFixed(2)}km
                                    {" · "}예상 {Math.ceil(summary.duration / 60)}분
                                    {isShortest && " · 최단거리"}
                                    {isFastest && " · 최소시간"}
                                </label>
                            </li>
                        ))}
                    </ol>
                </fieldset>
            )}
            {selectedRoute && <DrivingRouteMap sections={selectedRoute.sections} />}
        </section>
    );
}
