import { useEffect, useMemo, useRef } from "react";

export type DrivingSection = {
    roads?: { vertexes?: number[] }[];
};

type Point = [longitude: number, latitude: number];

function getRoadPaths(sections: DrivingSection[]) {
    const paths: Point[][] = [];
    for (const section of sections) {
        for (const road of section.roads ?? []) {
            const vertices = road.vertexes ?? [];
            const path: Point[] = [];
            for (let i = 0; i + 1 < vertices.length; i += 2) {
                const lon = vertices[i];
                const lat = vertices[i + 1];
                if (Number.isFinite(lon) && Number.isFinite(lat)) path.push([lon, lat]);
            }
            if (path.length < 2) continue;

            // 끝점과 시작점이 이어지는 도로만 같은 선으로 그려요.
            const previous = paths.at(-1);
            const last = previous?.at(-1);
            if (previous && last && last[0] === path[0][0] && last[1] === path[0][1]) {
                for (let i = 1; i < path.length; i++) previous.push(path[i]);
            } else {
                paths.push(path);
            }
        }
    }
    return paths;
}

export default function DrivingRouteMap({ sections }: { sections?: DrivingSection[] }) {
    const mapRef = useRef<HTMLDivElement>(null);
    const paths = useMemo(() => getRoadPaths(sections ?? []), [sections]);

    useEffect(() => {
        const container = mapRef.current;
        if (!container || !paths.length) return;

        const bounds = new kakao.maps.LatLngBounds();
        const lines = paths.map(path => path.map(([lon, lat]) => {
            const point = new kakao.maps.LatLng(lat, lon);
            bounds.extend(point);
            return point;
        }));
        const origin = lines[0][0];
        const lastLine = lines[lines.length - 1];
        const destination = lastLine[lastLine.length - 1];
        const map = new kakao.maps.Map(container, { center: origin, level: 4 });
        const overlays = [
            ...lines.map(path => new kakao.maps.Polyline({
                map, path, strokeColor: "#2563eb", strokeWeight: 6, strokeOpacity: 0.9,
            })),
            new kakao.maps.Marker({ map, position: origin, title: "차량 출발 지점" }),
            new kakao.maps.Marker({ map, position: destination, title: "차량 도착 지점" }),
        ];
        map.setBounds(bounds);

        return () => {
            overlays.forEach(overlay => overlay.setMap(null));
            container.replaceChildren();
        };
    }, [paths]);

    if (!paths.length) return <p>이 차량 경로는 지도에 표시할 좌표가 없어요.</p>;
    return (
        <div ref={mapRef} aria-label="선택한 차량 경로 지도"
            style={{ width: "100%", height: 320 }} />
    );
}
