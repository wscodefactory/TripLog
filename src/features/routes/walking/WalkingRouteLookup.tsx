import type { RouteTextKey } from "../../../i18n/routeTranslations";
import { routeErrorKey } from "../routeErrorKey";
import { useLanguage } from "../../../i18n/useLanguage";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "../../../components/ui/Icons";
import RouteOverview from "../RouteOverview";
import { useRouteLookup } from "../useRouteLookup";
import type { RouteLookupProps } from "../RouteResults";
import type { RoutePoint } from "../RoutePointSearch";
import WalkingRouteMap from "./WalkingRouteMap";
import {
    fetchWalkingRoute,
    formatWalkingDistance,
    walkingSeconds,
    type WalkingResult,
    type WalkingRoute,
    type WalkingAccess,
} from "./walkingNavigation";

export default function WalkingRouteLookup({
    start,
    end,
    onDurations,
    mapPanel,
}: RouteLookupProps) {
    const { t } = useLanguage();
    const [message, setMessage] = useState<RouteTextKey | "">("");
    const [access, setAccess] = useState<WalkingAccess | null>(null);
    const [routes, setRoutes] = useState<WalkingRoute[]>([]);
    const [entrance, setEntrance] = useState<RoutePoint | null>(null);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const selectedRoute = routes[selectedIndex];
    const [guidanceRoute, setGuidanceRoute] = useState<WalkingResult | null>(null);
    const remaining = guidanceRoute?.route;
    const summaryRoute = remaining ?? (routes.length === 1 ? selectedRoute : undefined);
    const displayedAccess = remaining ? guidanceRoute?.nearbyAccess : access;
    const walkingTime = (meters: number) => t("eta", { n: Math.ceil(walkingSeconds(meters) / 60) });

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
                result.startId == null || result.endId == null
                    ? "walkNearbyMissing"
                    : "walkDisconnected"
            );
        } else {
            const candidates: WalkingRoute[] = [result.route, ...(result.alternatives ?? [])];
            setRoutes(candidates);
            setEntrance(result.entrance ?? null);
            if (result.nearbyAccess) {
                setAccess(result.nearbyAccess);
            }
            onDurations(candidates.map(route => walkingSeconds(route.distance)));
            setMessage(candidates.length > 1 ? "walkCount" : "");
        }
    });

    return (
        <div>
            {/* 기존 수동 조회 버튼
            <button type="button" onClick={handleLookup} disabled={isLoading}>
                {isLoading ? "조회 중…" : "도보 경로 찾기"}
            </button>
            */}
            <p role="status" className={summaryRoute ? "walking-summary" : undefined}>
                {summaryRoute ? (
                    <>
                        <Icon name="walk" size={22} />
                        <span>
                            <strong>{walkingTime(summaryRoute.distance)}</strong>
                            {t(remaining ? "rerouted" : "walkRoute")} ·{" "}
                            {t("approxDistance", {
                                distance: formatWalkingDistance(summaryRoute.distance),
                            })}
                        </span>
                    </>
                ) : error ? (
                    t(routeErrorKey(error, "walkError"))
                ) : (
                    message && t(message, { n: routes.length })
                )}
            </p>
            {entrance && <p className="walking-note">{t("arrivalEntrance", { name: entrance.name })}</p>}
            {displayedAccess && (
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
            {!remaining && routes.length > 1 && (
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
                                            {walkingTime(route.distance)}
                                        </strong>
                                        {t("approxDistance", {
                                            distance: formatWalkingDistance(route.distance),
                                        })}
                                    </span>
                                </label>
                            </li>
                        ))}
                    </ol>
                </fieldset>
            )}
            {selectedRoute ? (
                <WalkingRouteMap
                    key={selectedIndex}
                    points={selectedRoute.points}
                    destination={entrance ?? end}
                    guidanceRoute={guidanceRoute}
                    onGuidanceRoute={setGuidanceRoute}
                    mapPanel={mapPanel}
                />
            ) : (
                mapPanel && createPortal(<RouteOverview point={end} />, mapPanel)
            )}
        </div>
    );
}
