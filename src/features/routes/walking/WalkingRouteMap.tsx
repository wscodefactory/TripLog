import { useLanguage } from "../../../i18n/useLanguage";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { observeRouteMapSize } from "../map/observeRouteMapSize";
import { drawWalkingRoute } from "./drawWalkingRoute";
import WalkingGuidance from "./WalkingGuidance";

import type { WalkingMapPoint, WalkingProgress, WalkingResult } from "./walkingNavigation";
import type { RoutePoint } from "../RoutePointSearch";

type WalkingRouteMapProps = {
    mapPanel: HTMLDivElement | null;
    points: WalkingMapPoint[];
    guidanceRoute: WalkingResult | null;
    destination: RoutePoint;
    onGuidanceRoute: (result: WalkingResult | null) => void;
};

export default function WalkingRouteMap({ points, guidanceRoute, destination, onGuidanceRoute, mapPanel }: WalkingRouteMapProps) {
    const { t } = useLanguage();
    const mapRef = useRef<HTMLDivElement>(null);
    const activeMap = useRef<kakao.maps.Map | null>(null);
    const markerPair = useRef<kakao.maps.Marker[]>([]);
    const startTitle = t("startMarker");
    const endTitle = destination.walkingEntrance ? destination.name : t("endMarker");
    const displayedPoints = guidanceRoute?.route?.points ?? points;
    const routeLine = useRef<ReturnType<typeof drawWalkingRoute> | null>(null);
    const [progress, setProgress] = useState<WalkingProgress | null>(null);
    const activeProgress = progress?.path === displayedPoints ? progress : null;

    useEffect(() => {
        const container = mapRef.current;
        if (!container || points.length === 0) return;

        activeMap.current = new kakao.maps.Map(container, {
            center: new kakao.maps.LatLng(points[0].lat, points[0].lon),
            level: 3,
        });
        return () => {
            activeMap.current = null;
            container.replaceChildren();
        };
    }, [points, mapPanel]);

    useEffect(() => {
        const map = activeMap.current;
        const container = mapRef.current;
        if (!map || !container || !displayedPoints.length) return;
        const path = displayedPoints.map(({ lat, lon }) => new kakao.maps.LatLng(lat, lon));
        const startMarker = new kakao.maps.Marker({
            map,
            position: path[0],
        });

        let endMarker: kakao.maps.Marker | undefined;
        const bounds = new kakao.maps.LatLngBounds();
        path.forEach((point) => bounds.extend(point));

        if (path.length > 1) {
            const arrival = destination.walkingEntrance
                ? new kakao.maps.LatLng(destination.latitude, destination.longitude)
                : path[path.length - 1];
            endMarker = new kakao.maps.Marker({
                map,
                position: arrival,
            });

            bounds.extend(arrival);
            map.setBounds(bounds);
            routeLine.current = drawWalkingRoute(map, path, displayedPoints);
        }

        markerPair.current = endMarker ? [startMarker, endMarker] : [startMarker];
        const stopObserving = observeRouteMapSize(container, map, () => {
            if (path.length > 1) map.setBounds(bounds);
            else map.setCenter(path[0]);
        });
        return () => {
            stopObserving();
            routeLine.current?.remove();
            routeLine.current = null;
            markerPair.current = [];
            startMarker.setMap(null);
            endMarker?.setMap(null);
        };
    }, [points, displayedPoints, mapPanel, destination]);

    useEffect(() => {
        markerPair.current[0]?.setTitle(startTitle);
        markerPair.current[1]?.setTitle(endTitle);
    }, [startTitle, endTitle, points, displayedPoints, mapPanel]);

    useEffect(() => {
        routeLine.current?.setProgress(activeProgress?.position ?? 0);
    }, [activeProgress, displayedPoints]);

    return (
        <div>
            <WalkingGuidance mapRef={activeMap} points={points} destination={destination}
                onGuidanceRoute={onGuidanceRoute} onMapProgress={setProgress} />
            {mapPanel && createPortal(<figure className="route-map-figure">
                <div
                    ref={mapRef}
                    aria-label={t("walkMap")}
                    className="route-map-canvas"
                />
                <figcaption>
                    {displayedPoints.some(point => point.approximateNext) && (
                        <p>{t("seoulStationCrossing")}{" "}
                            <a href="https://mediahub.seoul.go.kr/archives/2020183">{t("seoulCrossingSource")}</a>
                        </p>
                    )}
                    {activeProgress && (
                        <div className="walking-route-legend">
                            <span>{t("walkedPart")}</span>
                            <span>{t("remainingPart")}</span>
                        </div>
                    )}
                    {t("footpathData")} ©{" "}
                    <a href="https://www.openstreetmap.org/copyright">
                        OpenStreetMap contributors
                    </a>
                </figcaption>
            </figure>, mapPanel)}
        </div>
    );
}
