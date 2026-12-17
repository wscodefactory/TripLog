import { useLanguage } from "../../../i18n/useLanguage";
import { RouteMapContext } from "../map/useMapPin";
import { useContext, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { observeRouteMapSize } from "../map/observeRouteMapSize";
import RouteOverview from "../RouteOverview";
import type { RoutePoint } from "../RoutePointSearch";

import RouteLegend from "../map/RouteLegend";
import { routeLines, routePin, transitColors } from "../map/routeLines";

export type TransitStep = {
    // 기존에는 지도에서 사용할 이동 수단만 받았어요.
    // properties: { type: keyof typeof lineColors };
    properties: {
        type: keyof typeof transitColors;
        guidance: string;
        distance: number;
        time: number;
        stops?: { name: string }[];
        vehicles?: { name: string }[];
    };
    path?: { points?: [number, number][] } | null;
};

type TransitRouteMapProps = {
    mapPanel: HTMLDivElement;
    steps: TransitStep[];
    focus: number | null;
    onReset: () => void;
    start: RoutePoint;
    end: RoutePoint;
};

export default function TransitRouteMap({ steps, focus, onReset, start, end, mapPanel }: TransitRouteMapProps) {
    const { t } = useLanguage();
    const startTitle = start.isCurrentLocation ? t("currentLocation") : start.name;
    const endTitle = end.isCurrentLocation ? t("currentLocation") : end.name;
    const bindMap = useContext(RouteMapContext);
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

        if (focus === null) {
            bounds.extend(origin);
            bounds.extend(destination);
        }

        for (const [index, step] of steps.entries()) {
            if (focus !== null && index !== focus) continue;
            const points = step.path?.points;
            if (!points || points.length < 2) continue;

            const path = points.map(([lon, lat]) => new kakao.maps.LatLng(lat, lon));
            path.forEach((point) => bounds.extend(point));

            const type = step.properties.type;
            lines.push(...routeLines(map, path, transitColors[type], type === "WALKING", index * 2));
        }

        const startMarker = focus === null ? routePin(map, origin, startTitle) : null;
        const endMarker = focus === null ? routePin(map, destination, endTitle, true) : null;
        map.setBounds(bounds);
        const unbind = bindMap?.(map);
        const stopObserving = observeRouteMapSize(container, map, () => map.setBounds(bounds));

        return () => {
            unbind?.();
            stopObserving();
            lines.forEach((line) => line.setMap(null));
            startMarker?.setMap(null);
            endMarker?.setMap(null);
            container.replaceChildren();
        };
    }, [steps, focus, start, end, hasPath, mapPanel, startTitle, endTitle, bindMap]);

    if (!hasPath) return <>
        <p>{t("noMapPath")}</p>
        {createPortal(<RouteOverview point={end} />, mapPanel)}
    </>;

    return createPortal(
        <figure className="route-map-figure">
            <div ref={mapRef} aria-label={t("transitMap")}
                className="route-map-canvas" />
            <figcaption>
                {focus !== null && <button type="button" className="leg-reset" onClick={onReset}>{t("fullRoute")}</button>}
                <RouteLegend dashedWalk modes={Array.from(new Set(steps
                    .filter((step, i) => (focus === null || i === focus) && (step.path?.points?.length ?? 0) >= 2)
                    .map(step => step.properties.type === "WALKING" ? "walking" : step.properties.type === "BUS" ? "bus" : "subway")))} />
            </figcaption>
        </figure>, mapPanel
    );
}
