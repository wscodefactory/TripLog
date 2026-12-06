import { useState } from "react";
import { useRouteLookup } from "./useRouteLookup";
import type { RouteLookupProps } from "./RouteResults";
import WalkingRouteMap from "./WalkingRouteMap";
import { fetchWalkingRoute, formatWalkingDistance, walkingSeconds, type WalkingResult, type WalkingRoute, type WalkingAccess } from "./walkingNavigation";

function describeAccess({ startMeters, endMeters }: WalkingAccess) {
    return `출발지에서 약 ${startMeters}m, 도착지에서 약 ${endMeters}m 떨어진 보행로를 연결했어요. 표시 거리는 두 보행로 지점 사이의 거리예요.`;
}

function describeWalk(meters: number) {
    const distance = formatWalkingDistance(meters);
    return `도보 거리 약 ${distance} · 예상 ${Math.ceil(walkingSeconds(meters) / 60)}분`;
}

export default function WalkingRouteLookup({ start, end, onDurations }: RouteLookupProps) {
    const [message, setMessage] = useState("");
    const [accessNote, setAccessNote] = useState("");
    const [routes, setRoutes] = useState<WalkingRoute[]>([]);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const selectedRoute = routes[selectedIndex];
    const [guidanceRoute, setGuidanceRoute] = useState<WalkingResult | null>(null);
    const remaining = guidanceRoute?.route;
    const displayedAccess = remaining
        ? (guidanceRoute?.nearbyAccess ? describeAccess(guidanceRoute.nearbyAccess) : "")
        : accessNote;

    const { error, retry } = useRouteLookup(async () => {
        setRoutes([]);
        setAccessNote("");
        setSelectedIndex(0);
        setMessage("걸어서 갈 수 있는 길을 찾고 있어요.");

        const result = await fetchWalkingRoute(start, end);

        // setMessage(
        //     result.count === 0
        //         ? "이 주변에서 찾은 보행로가 없어요."
        //         : `주변 보행로 ${result.count}개를 찾았어요.`
        // );

        if (result.count === 0) {
            setMessage("이 주변에서 찾은 보행로가 없어요.");
        } else if (result.route === null) {
            setMessage(result.startId == null || result.endId == null
                ? "출발지나 도착지 근처에서 보행로를 찾지 못했어요. 가까운 출입구로 검색해 보세요."
                : "주변 보행로가 서로 이어지지 않아요. 다른 출입구로 검색해 보세요.");
        } else {
            const candidates: WalkingRoute[] = [result.route, ...(result.alternatives ?? [])];
            setRoutes(candidates);
            if (result.nearbyAccess) {
                setAccessNote(describeAccess(result.nearbyAccess));
            }
            onDurations(candidates.map(route => walkingSeconds(route.distance)));
            setMessage(candidates.length === 1
                ? describeWalk(result.route.distance)
                : `도보 경로 ${candidates.length}개를 찾았어요.`);
        }
    });

    return (
        <div>
            {/* 기존 수동 조회 버튼
            <button type="button" onClick={handleLookup} disabled={isLoading}>
                {isLoading ? "조회 중…" : "도보 경로 찾기"}
            </button>
            */}
            <p role="status">{remaining ? `다시 찾은 경로 · ${describeWalk(remaining.distance)}` : error ?? message}</p>
            {displayedAccess && <p>{displayedAccess}</p>}
            {error !== null && <button type="button" onClick={retry}>다시 시도</button>}
            {!remaining && routes.length > 1 && (
                <fieldset>
                    <legend>도보 경로 선택</legend>
                    {routes.map((route, index) => (
                        <label key={index}>
                            <input type="radio" name="walking-route"
                                checked={selectedIndex === index}
                                onChange={() => setSelectedIndex(index)} />
                            {index === 0 ? "최단거리" : "다른 도보 경로"} · {describeWalk(route.distance)}
                        </label>
                    ))}
                </fieldset>
            )}
            {selectedRoute && (
                <WalkingRouteMap key={selectedIndex} points={selectedRoute.points} destination={end}
                    guidanceRoute={guidanceRoute} onGuidanceRoute={setGuidanceRoute} />
            )}
        </div>
    );
}
