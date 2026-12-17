import { useLanguage } from "../../../i18n/useLanguage";
import { RouteMapContext } from "../map/useMapPin";
import { useContext, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { observeRouteMapSize } from "../map/observeRouteMapSize";
import RouteLegend from "../map/RouteLegend";
import { routeColors, routeLines, routePin } from "../map/routeLines";
import RouteOverview from "../RouteOverview";
import type { RoutePoint } from "../RoutePointSearch";

export type DrivingSection = {
    roads?: { vertexes?: number[] }[];
    guides?: { guidance?: string; distance?: number }[];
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

type DrivingRouteMapProps = {
    sections?: DrivingSection[];
    start: RoutePoint;
    end: RoutePoint;
    mapPanel: HTMLDivElement;
};

export default function DrivingRouteMap({ sections, start, end, mapPanel }: DrivingRouteMapProps) {
    const { t } = useLanguage();
    const startTitle = t("startMarker");
    const endTitle = t("endMarker");
    const bindMap = useContext(RouteMapContext);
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
        const origin = new kakao.maps.LatLng(start.latitude, start.longitude);
        const destination = new kakao.maps.LatLng(end.latitude, end.longitude);
        bounds.extend(origin);
        bounds.extend(destination);
        const map = new kakao.maps.Map(container, { center: origin, level: 4 });
        const overlays = [
            ...lines.flatMap(path => routeLines(map, path, routeColors.driving)),
            routePin(map, origin, startTitle),
            routePin(map, destination, endTitle, true),
        ];
        map.setBounds(bounds);
        const unbind = bindMap?.(map);
        const stopObserving = observeRouteMapSize(container, map, () => map.setBounds(bounds));

        return () => {
            unbind?.();
            stopObserving();
            overlays.forEach(overlay => overlay.setMap(null));
            container.replaceChildren();
        };
    }, [paths, mapPanel, start, end, startTitle, endTitle, bindMap]);

    if (!paths.length) return <>
        <p>{t("noDrivePath")}</p>
        {createPortal(<RouteOverview start={start} end={end} />, mapPanel)}
    </>;
    return createPortal(
        <figure className="route-map-figure">
            <div ref={mapRef} aria-label={t("driveMap")} className="route-map-canvas" />
            <figcaption><RouteLegend modes={["driving"]} /></figcaption>
        </figure>,
        mapPanel
    );
}
