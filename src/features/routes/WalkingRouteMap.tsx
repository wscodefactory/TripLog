import { useEffect, useRef, useState } from "react";
import { drawWalkingRoute } from "./drawWalkingRoute";
import WalkingGuidance from "./WalkingGuidance";

import type { WalkingMapPoint, WalkingProgress, WalkingResult } from "./walkingNavigation";
import type { RoutePoint } from "./RoutePointSearch";

type WalkingRouteMapProps = {
    points: WalkingMapPoint[];
    guidanceRoute: WalkingResult | null;
    destination: RoutePoint;
    onGuidanceRoute: (result: WalkingResult | null) => void;
};

export default function WalkingRouteMap({ points, guidanceRoute, destination, onGuidanceRoute }: WalkingRouteMapProps) {
    const mapRef = useRef<HTMLDivElement>(null);
    const activeMap = useRef<kakao.maps.Map | null>(null);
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
    }, [points]);

    useEffect(() => {
        const map = activeMap.current;
        if (!map || !displayedPoints.length) return;
        const path = displayedPoints.map(({ lat, lon }) => new kakao.maps.LatLng(lat, lon));
        const startMarker = new kakao.maps.Marker({
            map,
            position: path[0],
            title: "출발 지점",
        });

        let endMarker: kakao.maps.Marker | undefined;

        if (path.length > 1) {
            endMarker = new kakao.maps.Marker({
                map,
                position: path[path.length - 1],
                title: "도착 지점",
            });

            const bounds = new kakao.maps.LatLngBounds();
            path.forEach((point) => bounds.extend(point));
            map.setBounds(bounds);
            routeLine.current = drawWalkingRoute(map, path);
        }

        return () => {
            routeLine.current?.remove();
            routeLine.current = null;
            startMarker.setMap(null);
            endMarker?.setMap(null);
        };
    }, [points, displayedPoints]);

    useEffect(() => {
        routeLine.current?.setProgress(activeProgress?.position ?? 0);
    }, [activeProgress, displayedPoints]);

    return (
        <div>
            <WalkingGuidance mapRef={activeMap} points={points} destination={destination}
                onGuidanceRoute={onGuidanceRoute} onMapProgress={setProgress} />
            <figure style={{ margin: 0 }}>
                <div
                    ref={mapRef}
                    aria-label="도보 경로 지도"
                    style={{ width: "100%", height: 320 }}
                />
                <figcaption>
                    {activeProgress && (
                        <div className="walking-route-legend">
                            <span>걸어온 구간</span>
                            <span>남은 구간</span>
                        </div>
                    )}
                    보행로 데이터 ©{" "}
                    <a href="https://www.openstreetmap.org/copyright">
                        OpenStreetMap contributors
                    </a>
                </figcaption>
            </figure>
        </div>
    );
}
