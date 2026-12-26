import type { RouteTextKey } from "../../../i18n/routeTranslations";
import { routeErrorKey } from "../routeErrorKey";
import { useLanguage } from "../../../i18n/useLanguage";
import { useState } from "react";
import { createPortal } from "react-dom";
import { formatDuration } from "../formatDuration";
import TripEstimate from "../TripEstimate";
import RouteOverview from "../RouteOverview";
import { useRouteLookup } from "../useRouteLookup";
import type { RouteLookupProps } from "../RouteResults";
import type { RoutePoint } from "../RoutePointSearch";
import WalkingRouteMap from "./WalkingRouteMap";
import {
    estimateWalk,
    fetchWalkingRoute,
    formatWalkingDistance,
    walkingSeconds,
    type GuidanceState,
    type WalkingResult,
    type WalkingProgress,
    type WalkingRoute,
    type WalkingAccess,
} from "./walkingNavigation";

export default function WalkingRouteLookup({ start, end, onDurations, mapPanel }: RouteLookupProps) {
    const { t } = useLanguage();
    const [message, setMessage] = useState<RouteTextKey | "">("");
    const [access, setAccess] = useState<WalkingAccess | null>(null);
    const [routes, setRoutes] = useState<WalkingRoute[]>([]);
    const [entrance, setEntrance] = useState<RoutePoint | null>(null);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const selectedRoute = routes[selectedIndex];
    const [guidanceRoute, setGuidanceRoute] = useState<WalkingResult | null>(null);
    const remaining = guidanceRoute?.route;
    const [speed, setSpeed] = useState(4);
    const [state, setState] = useState<GuidanceState>("idle");
    const [progress, setProgress] = useState<WalkingProgress | null>(null);
    const summaryRoute = remaining ?? selectedRoute;
    const displayedAccess = remaining ? guidanceRoute?.nearbyAccess : access;
    const estimate = summaryRoute ? estimateWalk(summaryRoute, displayedAccess, progress) : null;
    const [external, setExternal] = useState(false);
    const walkingTime = (meters: number) => formatDuration(t, Math.ceil(walkingSeconds(meters, speed) / 60), true);

    const { error, retry } = useRouteLookup(async () => {
        setRoutes([]);
        setAccess(null);
        setEntrance(null);
        setSelectedIndex(0);
        setMessage("walkLoading");

        const result = await fetchWalkingRoute(start, end);

        // setMessage(
        //     result.count === 0
        //         ? "이 주변에서 찾은 보행로가 없어요."
        //         : `주변 보행로 ${result.count}개를 찾았어요.`
        // );

        if (result.count === 0) {
            setMessage("walkEmpty");
        } else if (result.route === null) {
            setMessage(
                !result.disconnected && (result.startId == null || result.endId == null)
                    ? "walkNearbyMissing"
                    : "walkDisconnected",
            );
        } else {
            const candidates: WalkingRoute[] = [result.route, ...(result.alternatives ?? [])];
            setExternal(result.provider === "osrm-foot");
            setRoutes(candidates);
            setEntrance(result.entrance ?? null);
            if (result.nearbyAccess) {
                setAccess(result.nearbyAccess);
            }
            onDurations(candidates.map(route => walkingSeconds(estimateWalk(route, result.nearbyAccess).total, speed)));
            setMessage(candidates.length > 1 ? "walkCount" : "");
        }
    });

    return (
        <div className={state === "idle" ? undefined : "walk-session"}>
            {/* 기존 수동 조회 버튼
            <button type="button" onClick={handleLookup} disabled={isLoading}>
                {isLoading ? "조회 중…" : "도보 경로 찾기"}
            </button>
            */}
            {state === "idle" && <p role="status">{error ? t(routeErrorKey(error, "walkError")) : message && t(message, { n: routes.length })}</p>}
            {estimate && <>
                {state === "waiting" || state === "offPath" ?
                    <p role="status" className="walk-stats">{t(state === "waiting" ? "waitingForSignal" : "offPath")}</p> :
                <TripEstimate hours={end.businessHours} mode="walking" inProgress={state === "tracking"} seconds={walkingSeconds(estimate.remaining, speed)} meters={estimate.remaining}>
                    {estimate.percent !== null && (
                        <div className="walk-progress">
                            <b>{t("walkProgress", { n: estimate.percent, distance: formatWalkingDistance(estimate.total) })}</b>
                            <progress aria-label={t("walkRoute")} max="100" value={estimate.percent} />
                        </div>
                    )}
                    {remaining && <b>{t("rerouted")}</b>}
                </TripEstimate>}
                <fieldset className="route-modes">
                    <legend>{t("walkPace")}</legend>
                    <div className="route-mode-options pace-options">
                        {(["slowWalk", "normalWalk", "fastWalk"] as const).map((label, index) => (
                            <label key={label}>
                                <input type="radio" name="walk-pace" checked={speed === index + 3} onChange={() => {
                                    const next = index + 3;
                                    setSpeed(next);
                                    onDurations(routes.map(route => walkingSeconds(estimateWalk(route, access).total, next)));
                                }} />
                                {t(label)}<small>{index + 3} km/h</small>
                            </label>
                        ))}
                    </div>
                </fieldset>
            </>}
            {entrance && <p className="walking-note">{t("arrivalEntrance", { name: entrance.name })}</p>}
            {(remaining ? guidanceRoute?.provider === "osrm-foot" : external) &&
                <p className="walking-note">{t("footProvider")} · <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noreferrer">OSRM</a></p>}
            {state === "idle" && displayedAccess && (displayedAccess.startMeters > 0 || displayedAccess.endMeters > 0) && (
                <p className="walking-note">
                    {t("walkAccess", {
                        start: displayedAccess.startMeters,
                        end: displayedAccess.endMeters,
                    })}
                </p>
            )}
            {error !== null && (
                <button type="button" onClick={retry}>
                    {t("retry")}
                </button>
            )}
            {state === "idle" && !remaining && routes.length > 1 && (
                <fieldset className="route-modes">
                    <legend>{t("selectWalk")}</legend>
                    <ol className="route-choice-list">
                        {routes.map((route, index) => (
                            <li key={index}>
                                <label>
                                    <input
                                        type="radio"
                                        name="walking-route"
                                        checked={selectedIndex === index}
                                        onChange={() => setSelectedIndex(index)}
                                    />
                                    <span>
                                        <strong>
                                            {t(index === 0 ? "shortest" : "alternativeWalk")} ·{" "}
                                            {walkingTime(estimateWalk(route, access).total)}
                                        </strong>
                                        {t("approxDistance", {
                                            distance: formatWalkingDistance(estimateWalk(route, access).total),
                                        })}
                                    </span>
                                </label>
                            </li>
                        ))}
                    </ol>
                </fieldset>
            )}
            {selectedRoute && mapPanel ? (
                <WalkingRouteMap
                    key={selectedIndex}
                    points={selectedRoute.points}
                    origin={start}
                    access={access}
                    progress={progress}
                    onState={setState}
                    onProgress={setProgress}
                    destination={entrance ?? end}
                    guidanceRoute={guidanceRoute}
                    onGuidanceRoute={setGuidanceRoute}
                    mapPanel={mapPanel}
                />
            ) : (
                mapPanel && createPortal(<RouteOverview start={start} end={end} />, mapPanel)
            )}
        </div>
    );
}
