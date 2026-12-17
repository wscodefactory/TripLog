import { useLanguage } from "../../../i18n/useLanguage";
import { RouteMapContext } from "../map/useMapPin";
import { useContext, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { observeRouteMapSize } from "../map/observeRouteMapSize";
import { drawWalkingRoute } from "./drawWalkingRoute";
import { routePin } from "../map/routeLines";
import RouteLegend from "../map/RouteLegend";
import WalkingGuidance from "./WalkingGuidance";

import type { GuidanceState, WalkingAccess, WalkingMapPoint, WalkingProgress, WalkingResult } from "./walkingNavigation";
import type { RoutePoint } from "../RoutePointSearch";

type WalkingRouteMapProps = {
    mapPanel: HTMLDivElement | null;
    points: WalkingMapPoint[];
    access?: WalkingAccess | null;
    origin: RoutePoint;
    progress: WalkingProgress | null;
    onState: (value: GuidanceState) => void;
    onProgress: (progress: WalkingProgress | null) => void;
    guidanceRoute: WalkingResult | null;
    destination: RoutePoint;
    onGuidanceRoute: (result: WalkingResult | null) => void;
};

export default function WalkingRouteMap({
    points,
    origin,
    access,
    progress,
    onProgress,
    onState,
    guidanceRoute,
    destination,
    onGuidanceRoute,
    mapPanel,
}: WalkingRouteMapProps) {
    const { t } = useLanguage();
    const mapRef = useRef<HTMLDivElement>(null);
    const bindMap = useContext(RouteMapContext);
    const activeMap = useRef<kakao.maps.Map | null>(null);
    const startTitle = t("startMarker");
    const endTitle = t("endMarker");
    const displayedPoints = guidanceRoute?.route?.points ?? points;
    const routeLine = useRef<ReturnType<typeof drawWalkingRoute> | null>(null);
    const livePositionRef = useRef<kakao.maps.LatLng | null>(null);
    const activeProgress = progress?.path === displayedPoints ? progress : null;

    useEffect(() => {
        const container = mapRef.current;
        if (!container || points.length === 0) return;

        activeMap.current = new kakao.maps.Map(container, {
            center: new kakao.maps.LatLng(points[0].lat, points[0].lon),
            level: 3,
        });
        const unbind = bindMap?.(activeMap.current);
        return () => {
            unbind?.();
            activeMap.current = null;
            container.replaceChildren();
        };
    }, [points, mapPanel, bindMap]);

    useEffect(() => {
        const map = activeMap.current;
        const container = mapRef.current;
        if (!map || !container || !displayedPoints.length) return;
        const path = displayedPoints.map(({ lat, lon }) => new kakao.maps.LatLng(lat, lon));
        const departure = guidanceRoute ? path[0] : new kakao.maps.LatLng(origin.latitude, origin.longitude);
        const startMarker = routePin(map, departure, startTitle);
        let endMarker: kakao.maps.CustomOverlay | undefined;
        const bounds = new kakao.maps.LatLngBounds();
        path.forEach((point) => bounds.extend(point));
        bounds.extend(departure);

        if (path.length > 1) {
            const arrival = new kakao.maps.LatLng(destination.latitude, destination.longitude);
            endMarker = routePin(map, arrival, endTitle, true, destination.walkingEntrance ? destination.name : undefined);

            bounds.extend(arrival);
            if (livePositionRef.current) map.setCenter(livePositionRef.current);
            else map.setBounds(bounds);
            routeLine.current = drawWalkingRoute(map, path, displayedPoints);
        }

        const stopObserving = observeRouteMapSize(container, map, () => {
            if (livePositionRef.current) {
                map.setCenter(livePositionRef.current);
                return;
            }
            if (path.length > 1) map.setBounds(bounds);
            else map.setCenter(path[0]);
        });
        return () => {
            stopObserving();
            routeLine.current?.remove();
            routeLine.current = null;
            startMarker.setMap(null);
            endMarker?.setMap(null);
        };
    }, [points, displayedPoints, mapPanel, destination, origin, guidanceRoute, startTitle, endTitle]);

    useEffect(() => {
        routeLine.current?.setProgress(activeProgress?.position ?? 0);
    }, [activeProgress, displayedPoints]);

    return (
        <div className="walk-navigation">
            <WalkingGuidance
                mapRef={activeMap}
                livePositionRef={livePositionRef}
                points={points}
                access={access}
                destination={destination}
                onGuidanceRoute={onGuidanceRoute}
                onState={onState}
                onMapProgress={onProgress}
            />
            {mapPanel &&
                createPortal(
                    <figure className="route-map-figure">
                        <div ref={mapRef} aria-label={t("walkMap")} className="route-map-canvas" />
                        <figcaption>
                            {displayedPoints.some((point) => point.approximateNext) && (
                                <p>
                                    {t("seoulStationCrossing")}{" "}
                                    <a href="https://mediahub.seoul.go.kr/archives/2020183">
                                        {t("seoulCrossingSource")}
                                    </a>
                                </p>
                            )}
                            <RouteLegend modes={activeProgress ? ["walked", "walking"] : ["walking"]} />
                            {activeProgress && <span className="walking-key">{t("myPosition")}</span>}
                            <br />{t("footpathData")} ©{" "}
                            <a href="https://www.openstreetmap.org/copyright">
                                OpenStreetMap contributors
                            </a> · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noreferrer">{t("fixMap")}</a>
                        </figcaption>
                    </figure>,
                    mapPanel,
                )}
        </div>
    );
}
