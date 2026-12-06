import { useState } from "react";
import { useRouteLookup } from "./useRouteLookup";
import type { RouteLookupProps } from "./RouteResults";
import TransitRouteMap, { type TransitStep } from "./TransitRouteMap";
import TransitStepList from "./TransitStepList";

const transitLabels = {
    BUS: "버스",
    SUBWAY: "지하철",
    BUS_AND_SUBWAY: "버스 + 지하철",
};

type TransitRoute = {
    properties: {
        type: keyof typeof transitLabels;
        totalDistance: number;
        totalTime: number;
        transfers: number;
        fare?: { value?: number } | null;
    };
    steps: TransitStep[];
};

const sortOptions = [
    { value: "distance", label: "최단거리" },
    { value: "transfers", label: "최소환승" },
    { value: "time", label: "최소시간" },
    { value: "walking", label: "최소도보" },
] as const;

type SortCriterion = (typeof sortOptions)[number]["value"];

function getWalkingMeters(steps: TransitStep[]): number | null {
    if (steps.length === 0) return null;

    let meters = 0;
    for (const { properties } of steps) {
        if (properties.type !== "WALKING") continue;
        if (!Number.isFinite(properties.distance) || properties.distance < 0) {
            return null;
        }
        meters += properties.distance;
    }
    return meters;
}

function getSortedItems(routes: TransitRoute[], criterion: SortCriterion) {

    const items = routes.map((route, id) => ({
        route, id, walkingMeters: getWalkingMeters(route.steps),
    }));

    if (criterion === "distance") return items;

    return items.sort((a, b) => {
        const first = a.route.properties;
        const second = b.route.properties;

        const time = first.totalTime - second.totalTime;
        const transfers = first.transfers - second.transfers;
        const distance = first.totalDistance - second.totalDistance;

        if (criterion === "transfers") {
            return transfers || time || distance;
        }

        if (criterion === "walking" && a.walkingMeters !== b.walkingMeters) {
            if (a.walkingMeters === null) return 1;
            if (b.walkingMeters === null) return -1;
            return a.walkingMeters - b.walkingMeters;
        }

        return time || transfers || distance;
    });
}

export default function TransitRouteList({ start, end, onDurations }: RouteLookupProps) {
    const [routes, setRoutes] = useState<TransitRoute[]>([]);
    const [message, setMessage] = useState("");
    const [criterion, setCriterion] = useState<SortCriterion>("distance");
    const sortedItems = getSortedItems(routes, criterion);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const selectedRoute = selectedId === null ? null : routes[selectedId];

    const { error, retry } = useRouteLookup(async () => {
        setRoutes([]);
        setSelectedId(null);
        setMessage("대중교통 경로를 찾고 있어요.");

        const response = await fetch("/api/transit/routes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ start, end }),
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message ?? "대중교통 경로를 불러오지 못했어요.");
        }

        const candidates: TransitRoute[] = result.routes;
        setRoutes(candidates);
        onDurations(candidates.map(route => route.properties.totalTime));
        setMessage(
            candidates.length === 0
                ? "두 장소를 잇는 대중교통 경로가 없어요."
                // : `대중교통 경로 ${candidates.length}개 · 최단거리순`
                : `대중교통 경로 ${candidates.length}개`
        );
    });

    return (
        <section aria-label="대중교통 경로">
            {/* 기존 수동 조회 버튼
            <button type="button" onClick={handleLookup} disabled={isLoading}>
                {isLoading ? "조회 중…" : "대중교통 경로 찾기"}
            </button>
            */}

            <p role="status">{error ?? message}</p>
            {error !== null && <button type="button" onClick={retry}>다시 시도</button>}

            {/* {routes.length > 0 && (
                <ol>
                    {routes.map(({ properties }, index) => (
                        <li key={index}>
                            <strong>{transitLabels[properties.type]}</strong>
                            {" · "}{properties.totalDistance.toLocaleString("ko-KR")}m
                            {" · "}{Math.ceil(properties.totalTime / 60)}분
                            {" · "}환승 {properties.transfers}회
                        </li>
                    ))}
                </ol>
            )} */}

            {sortedItems.length > 0 && (
                <>
                    <fieldset>
                        <legend>경로 정렬</legend>

                        {sortOptions.map((option) => (
                            <label key={option.value}>
                                <input
                                    type="radio"
                                    name="transit-sort"
                                    checked={criterion === option.value}
                                    onChange={() => setCriterion(option.value)}
                                />
                                {option.label}
                            </label>
                        ))}
                    </fieldset>

                    <ol>
                        {sortedItems.map(({ route: { properties }, id, walkingMeters }) => (
                            // <li key={id}>
                            //     <strong>{transitLabels[properties.type]}</strong>
                            //     {" · "}{properties.totalDistance.toLocaleString("ko-KR")}m
                            //     {" · "}{Math.ceil(properties.totalTime / 60)}분
                            //     {" · "}환승 {properties.transfers}회
                            // </li>

                            <li key={id}>
                                <label>
                                    <input
                                        type="radio"
                                        name="transit-route-choice"
                                        checked={selectedId === id}
                                        onChange={() => setSelectedId(id)}
                                    />
                                    <strong>{transitLabels[properties.type]}</strong>
                                    {" · "}총 {properties.totalDistance.toLocaleString("ko-KR")}m
                                    {" ("}{walkingMeters === null
                                        ? "도보 거리 정보 없음"
                                        : `도보 ${walkingMeters.toLocaleString("ko-KR")}m`}{")"}
                                    {" · "}{Math.ceil(properties.totalTime / 60)}분
                                    {" · "}환승 {properties.transfers}회
                                    {properties.fare?.value != null && (
                                        <>{" · "}예상 요금 {properties.fare.value.toLocaleString("ko-KR")}원</>
                                    )}
                                </label>
                            </li>
                        ))}
                    </ol>
                    
                    {/* 기존에는 선택한 경로의 지도만 표시했어요.
                    {selectedRoute && (
                        <TransitRouteMap steps={selectedRoute.steps} start={start} end={end} />
                    )}
                    */}
                    {selectedRoute && (
                        <>
                            <TransitRouteMap steps={selectedRoute.steps} start={start} end={end} />
                            <TransitStepList steps={selectedRoute.steps} />
                        </>
                    )}
                </>
            )}
        </section>
    );
}
