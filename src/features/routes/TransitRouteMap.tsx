import { useEffect, useRef } from "react";
import type { RoutePoint } from "./RouteSearchForm";

const lineColors = {
    WALKING: "#52606d",
    BUS: "#167447",
    SUBWAY: "#7146b5",
};

export type TransitStep = {
    // 기존에는 지도에서 사용할 이동 수단만 받았어요.
    // properties: { type: keyof typeof lineColors };
    properties: {
        type: keyof typeof lineColors;
        guidance: string;
        distance: number;
        time: number;
        stops?: { name: string }[];
    };
    path?: { points?: [number, number][] } | null;
};

type TransitRouteMapProps = {
    steps: TransitStep[];
    start: RoutePoint;
    end: RoutePoint;
};

export default function TransitRouteMap({ steps, start, end }: TransitRouteMapProps) {
    const mapRef = useRef<HTMLDivElement>(null);
    const hasPath = steps.some((step) => (step.path?.points?.length ?? 0) >= 2);

    useEffect(() => {
        const container = mapRef.current;
        if (!container || !hasPath) return;

        const origin = new kakao.maps.LatLng(start.latitude, start.longitude);
        const destination = new kakao.maps.LatLng(end.latitude, end.longitude);
        const map = new kakao.maps.Map(container, { center: origin, level: 4 });
        const bounds = new kakao.maps.LatLngBounds();
        const lines: kakao.maps.Polyline[] = [];

        bounds.extend(origin);
        bounds.extend(destination);

        for (const step of steps) {
            const points = step.path?.points;
            if (!points || points.length < 2) continue;

            const path = points.map(([lon, lat]) => new kakao.maps.LatLng(lat, lon));
            path.forEach((point) => bounds.extend(point));

            lines.push(new kakao.maps.Polyline({
                map,
                path,
                strokeColor: lineColors[step.properties.type],
                strokeWeight: 5,
                strokeOpacity: 0.9,
                strokeStyle: step.properties.type === "WALKING" ? "dashed" : "solid",
            }));
        }

        const startMarker = new kakao.maps.Marker({ map, position: origin, title: start.name });
        const endMarker = new kakao.maps.Marker({ map, position: destination, title: end.name });
        map.setBounds(bounds);

        return () => {
            lines.forEach((line) => line.setMap(null));
            startMarker.setMap(null);
            endMarker.setMap(null);
            container.replaceChildren();
        };
    }, [steps, start, end, hasPath]);

    if (!hasPath) return <p>이 경로는 지도에 표시할 좌표가 없어요.</p>;

    return (
        <figure style={{ margin: 0 }}>
            <div ref={mapRef} aria-label="선택한 대중교통 경로 지도"
                style={{ width: "100%", height: 320 }} />
            <figcaption>도보는 회색 점선 · 버스는 초록색 · 지하철은 보라색</figcaption>
        </figure>
    );
}
