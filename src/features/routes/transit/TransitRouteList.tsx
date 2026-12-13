import type { RouteTextKey } from "../../../i18n/routeTranslations";
import { routeErrorKey } from "../routeErrorKey";
import { useLanguage } from "../../../i18n/useLanguage";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "../../../components/ui/Icons";
import RouteOverview from "../RouteOverview";
import { useRouteLookup } from "../useRouteLookup";
import type { RouteLookupProps } from "../RouteResults";
import TransitRouteMap, { type TransitStep } from "./TransitRouteMap";
import TransitStepList from "./TransitStepList";

const transitLabels = {
    BUS: "bus",
    SUBWAY: "subway",
    BUS_AND_SUBWAY: "busSubway",
} as const;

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
    { value: "distance", label: "shortest", icon: "route" },
    { value: "transfers", label: "fewestTransfers", icon: "swap" },
    { value: "time", label: "fastest", icon: "clock" },
    { value: "walking", label: "leastWalking", icon: "walk" },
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
        route,
        id,
        walkingMeters: getWalkingMeters(route.steps),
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

export default function TransitRouteList({ start, end, onDurations, mapPanel }: RouteLookupProps) {
    const { language, t } = useLanguage();
    const [routes, setRoutes] = useState<TransitRoute[]>([]);
    const [message, setMessage] = useState<RouteTextKey | "">("");
    const [criterion, setCriterion] = useState<SortCriterion>("distance");
    const sortedItems = getSortedItems(routes, criterion);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const selectedRoute = selectedId === null ? null : routes[selectedId];

    const { error, retry } = useRouteLookup(async () => {
        setRoutes([]);
        setSelectedId(null);
        setMessage("transitLoading");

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
                ? "transitEmpty"
                : // : `대중교통 경로 ${candidates.length}개 · 최단거리순`
                  "transitCount"
        );
    });

    return (
        <section aria-label={t("transitRoutes")}>
            {/* 기존 수동 조회 버튼
            <button type="button" onClick={handleLookup} disabled={isLoading}>
                {isLoading ? "조회 중…" : "대중교통 경로 찾기"}
            </button>
            */}

            <p role="status">
                {error
                    ? t(routeErrorKey(error, "transitError"))
                    : message && t(message, { n: routes.length })}
            </p>
            {error !== null && (
                <button type="button" onClick={retry}>
                    {t("retry")}
                </button>
            )}
            {mapPanel &&
                (selectedRoute ? (
                    <TransitRouteMap
                        steps={selectedRoute.steps}
                        start={start}
                        end={end}
                        mapPanel={mapPanel}
                    />
                ) : (
                    createPortal(<RouteOverview point={end} />, mapPanel)
                ))}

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
                    <fieldset className="route-modes">
                        <legend>{t("chooseRoute")}</legend>
                        <div className="route-mode-options route-criteria">
                            {sortOptions.map(option => (
                                <label key={option.value}>
                                    <input
                                        type="radio"
                                        name="transit-sort"
                                        checked={criterion === option.value}
                                        onChange={() => setCriterion(option.value)}
                                    />
                                    <Icon name={option.icon} size={16} />
                                    {t(option.label)}
                                </label>
                            ))}
                        </div>
                    </fieldset>

                    <ol className="route-choice-list" aria-label={t("transitList")}>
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
                                    <span>
                                        <strong>
                                            {t(transitLabels[properties.type])} ·{" "}
                                            {t("minutes", {
                                                n: Math.ceil(properties.totalTime / 60),
                                            })}
                                        </strong>
                                        {t("totalMeters", {
                                            n: properties.totalDistance.toLocaleString(language),
                                        })}{" "}
                                        · {t("transfers", { n: properties.transfers })}
                                        {" · "}
                                        {walkingMeters === null
                                            ? t("noWalkDistance")
                                            : t("walkMeters", {
                                                  n: walkingMeters.toLocaleString(language),
                                              })}
                                        {properties.fare?.value != null && (
                                            <>
                                                {" "}
                                                ·{" "}
                                                {t("estimatedFare", {
                                                    amount: properties.fare.value.toLocaleString(
                                                        language,
                                                        { style: "currency", currency: "KRW" }
                                                    ),
                                                })}
                                            </>
                                        )}
                                    </span>
                                </label>
                            </li>
                        ))}
                    </ol>

                    {/* 기존에는 선택한 경로의 지도만 표시했어요.
                    {selectedRoute && (
                        <TransitRouteMap steps={selectedRoute.steps} start={start} end={end} />
                    )}
                    */}
                    {selectedRoute && <TransitStepList steps={selectedRoute.steps} />}
                </>
            )}
        </section>
    );
}
