import type { RouteTextKey } from "../../../i18n/routeTranslations";
import { routeErrorKey } from "../routeErrorKey";
import { useLanguage } from "../../../i18n/useLanguage";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "../../../components/ui/Icons";
import RouteOverview from "../RouteOverview";
import { useRouteLookup } from "../useRouteLookup";
import type { RouteLookupProps } from "../RouteResults";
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

export default function DrivingRouteList({ start, end, onDurations, mapPanel }: RouteLookupProps) {
    const { t } = useLanguage();
    const [routes, setRoutes] = useState<DrivingRoute[]>([]);
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
    const [message, setMessage] = useState<RouteTextKey | "">("");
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
        setMessage("driveLoading");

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
        setMessage(candidates.length > 0 ? "driveCount" : "driveEmpty");
    });

    return (
        <section aria-label={t("driveRoutes")}>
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

            <p role="status">
                {error
                    ? t(routeErrorKey(error, "driveError"))
                    : message && t(message, { n: routes.length })}
            </p>
            {error !== null && (
                <button type="button" onClick={retry}>
                    {t("retry")}
                </button>
            )}

            {routes.length > 0 && (
                <fieldset className="route-modes">
                    <legend>{t("chooseDrive")}</legend>
                    <div className="route-mode-options route-criteria">
                        <button
                            type="button"
                            onClick={() => selectFirstBy("distance")}
                            className={selectedRoute?.isShortest ? "is-current" : undefined}
                        >
                            <Icon name="route" size={16} />
                            {t("shortest")}
                        </button>
                        <button
                            type="button"
                            onClick={() => selectFirstBy("duration")}
                            className={selectedRoute?.isFastest ? "is-current" : undefined}
                        >
                            <Icon name="clock" size={16} />
                            {t("fastest")}
                        </button>
                    </div>
                    <ol className="route-choice-list" aria-label={t("driveList")}>
                        {routes.map(({ summary, isShortest, isFastest }, index) => (
                            <li key={index}>
                                <label>
                                    <input
                                        type="radio"
                                        name="driving-route"
                                        checked={selectedIndex === index}
                                        onChange={() => setSelectedIndex(index)}
                                    />
                                    <span>
                                        <strong>
                                            {t("routeNumber", { n: index + 1 })} ·{" "}
                                            {t("eta", { n: Math.ceil(summary.duration / 60) })}
                                        </strong>
                                        {(summary.distance / 1000).toFixed(2)}km
                                        {isShortest && ` · ${t("shortest")}`}
                                        {isFastest && ` · ${t("fastest")}`}
                                    </span>
                                </label>
                            </li>
                        ))}
                    </ol>
                </fieldset>
            )}
            {mapPanel &&
                (selectedRoute ? (
                    <DrivingRouteMap
                        sections={selectedRoute.sections}
                        destination={end}
                        mapPanel={mapPanel}
                    />
                ) : (
                    createPortal(<RouteOverview point={end} />, mapPanel)
                ))}
        </section>
    );
}
