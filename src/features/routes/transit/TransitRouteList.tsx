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
import TripEstimate from "../TripEstimate";
import { transitWalkingMeters } from "./transitWalking";
import { transitColor } from "./transitColors";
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

function getSortedItems(routes: TransitRoute[], criterion: SortCriterion) {
    const items = routes.map((route, id) => ({
        route,
        id,
        walkingMeters: transitWalkingMeters(route.properties.totalDistance, route.steps),
    }));

    return items.sort((a, b) => {
        const first = a.route.properties;
        const second = b.route.properties;

        const time = first.totalTime - second.totalTime;
        const transfers = first.transfers - second.transfers;
        const distance = first.totalDistance - second.totalDistance;

        if (criterion === "distance") return distance || time || transfers;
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
    const [walkLimit, setWalkLimit] = useState(0);
    const allItems = getSortedItems(routes, criterion);
    const eligible = walkLimit ? allItems.filter(item =>
        item.walkingMeters !== null && item.walkingMeters <= walkLimit
    ) : allItems;
    const noMatch = walkLimit > 0 && !eligible.length;
    const sortedItems = noMatch ? getSortedItems(routes, "walking").slice(0, 1) : eligible;
    const [manualId, setManualId] = useState<number | null>(null);
    const selectedId = manualId ?? sortedItems[0]?.id;
    const selectedRoute = routes[selectedId];
    const firstRide = selectedRoute?.steps.find(step => step.properties.type !== "WALKING");
    const selectedWalk = sortedItems.find(item => item.id === selectedId)?.walkingMeters;
    const [focus, setFocus] = useState<number | null>(null);
    const [showAll, setShowAll] = useState(false);
    const choices = showAll ? sortedItems : sortedItems.filter((item, i) => i < 3 || item.id === selectedId);

    const { error, retry } = useRouteLookup(async () => {
        setRoutes([]);
        setManualId(null);
        setFocus(null);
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
                        focus={focus}
                        onReset={() => setFocus(null)}
                        start={start}
                        end={end}
                        mapPanel={mapPanel}
                    />
                ) : (
                    createPortal(<RouteOverview start={start} end={end} />, mapPanel)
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
                    <TripEstimate hours={end.businessHours} mode="transit" color={firstRide && transitColor(firstRide)}
                        seconds={selectedRoute.properties.totalTime} meters={selectedRoute.properties.totalDistance}>
                        <b>{t("transfers", { n: selectedRoute.properties.transfers })}</b>
                        {selectedWalk != null && <b>{t("walkMeters", { n: selectedWalk.toLocaleString(language) })}</b>}
                    </TripEstimate>
                    <fieldset className="route-modes">
                        <legend>{t("chooseRoute")}</legend>
                        <div className="route-mode-options route-criteria">
                            {sortOptions.map(option => (
                                <label key={option.value}>
                                    <input
                                        type="radio"
                                        name="transit-sort"
                                        checked={criterion === option.value}
                                        onChange={() => {
                                            setCriterion(option.value);
                                            setManualId(null);
                                            setFocus(null);
                                            setShowAll(false);
                                        }}
                                    />
                                    <Icon name={option.icon} size={16} />
                                    {t(option.label)}
                                </label>
                            ))}
                        </div>
                    </fieldset>

                    <fieldset className="route-modes walk-limit">
                        <legend>{t("walkLimit")}</legend>
                        <div className="route-mode-options">
                            {[0, 300, 500, 1000].map(limit => (
                                <label key={limit}>
                                    <input type="radio" name="walk-limit" checked={walkLimit === limit}
                                        onChange={() => {
                                            setWalkLimit(limit);
                                            if (limit) setCriterion("walking");
                                            setManualId(null);
                                            setFocus(null);
                                            setShowAll(false);
                                        }} />
                                    {limit ? limit + "m" : t("anyWalk")}
                                </label>
                            ))}
                        </div>
                        <p className="walking-note">{t("walkEstimateMethod")}</p>
                        {noMatch && <p role="status">{t(selectedWalk == null ? "noWalkDistance" : "noWalkMatch")}</p>}
                    </fieldset>
                    <ol className="route-choice-list" aria-label={t("transitList")}>
                        {choices.map(({ route: { properties, steps }, id, walkingMeters }) => (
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
                                        onChange={() => { setManualId(id); setFocus(null); }}
                                    />
                                    <span>
                                        <strong>
                                            {t(transitLabels[properties.type])} ·{" "}
                                            {t("minutes", {
                                                n: Math.ceil(properties.totalTime / 60),
                                            })}
                                        </strong>
                                        <span className="transit-legs">
                                            {steps.filter(step => step.properties.type !== "WALKING").map((step, index) => (
                                                <span key={index}>
                                                    <i style={{ backgroundColor: transitColor(step) }} />
                                                    {step.properties.vehicles?.[0]?.name || t(step.properties.type === "BUS" ? "bus" : "subway")}
                                                </span>
                                            ))}
                                        </span>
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
                    {(showAll || sortedItems.length > choices.length) && <button className="route-more" type="button" aria-expanded={showAll}
                        onClick={() => setShowAll(!showAll)}>
                        {showAll ? t("fewerRoutes") : t("moreRoutes", { n: sortedItems.length - choices.length })}
                    </button>}
                    <TransitStepList key={selectedId} steps={selectedRoute.steps} focus={focus} onFocus={setFocus} />
                </>
            )}
        </section>
    );
}
