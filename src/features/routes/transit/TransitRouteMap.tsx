import { useLanguage } from "../../../i18n/useLanguage";
import { RouteMapContext } from "../map/useMapPin";
import { useContext, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { observeRouteMapSize } from "../map/observeRouteMapSize";
import RouteOverview from "../RouteOverview";
import type { RoutePoint } from "../RoutePointSearch";

import { LegendItem } from "../map/RouteLegend";
import { routeLines, routePin } from "../map/routeLines";
import { transitColor } from "./transitColors";

export type TransitStep = {
    // 기존에는 지도에서 사용할 이동 수단만 받았어요.
    // properties: { type: keyof typeof lineColors };
    properties: {
        type: "WALKING" | "BUS" | "SUBWAY";
        guidance: string;
        distance: number;
        time: number;
        stops?: { name: string }[];
        vehicles?: { name: string; type?: string }[];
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
    const startLabel = t("startMarker");
    const endLabel = t("endMarker");
    const startTitle = start.isCurrentLocation ? t("currentLocation") : start.name;
    const endTitle = end.isCurrentLocation ? t("currentLocation") : end.name;
    const bindMap = useContext(RouteMapContext);
    const mapRef = useRef<HTMLDivElement>(null);
    const segments = steps.filter((step, i) =>
        (focus === null || focus === i) && (step.path?.points?.length ?? 0) >= 2);
    const hasPath = segments.length > 0;
    const legend = new Map<string, TransitStep>();
    for (const step of segments) {
        const { type, vehicles } = step.properties;
        const mode = type === "WALKING" ? t("walking") : type === "BUS" ? t("bus") : t("subway");
        const name = vehicles?.[0]?.name;
        legend.set(name ? `${mode} ${name}` : mode, step);
    }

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
            lines.push(...routeLines(map, path, transitColor(step), type === "WALKING", index * 2));
        }

        // 전체 경로에서 짧은 마지막 구간을 핀이 가리지 않도록 지도 바깥 방향에 표시해요.
        const middle = (bounds.getNorthEast().getLat() + bounds.getSouthWest().getLat()) / 2;
        const startSide = start.latitude < middle ? "below" : "above";
        const endSide = end.latitude < middle ? "below" : "above";
        const startMarker = focus === null ? routePin(map, origin, startLabel, false, startTitle, startSide) : null;
        const endMarker = focus === null ? routePin(map, destination, endLabel, true, endTitle, endSide) : null;
        const fit = () => focus === null ? map.setBounds(bounds, 58, 36, 58, 36) : map.setBounds(bounds);
        fit();
        const unbind = bindMap?.(map);
        const stopObserving = observeRouteMapSize(container, map, fit);

        return () => {
            unbind?.();
            stopObserving();
            lines.forEach((line) => line.setMap(null));
            startMarker?.setMap(null);
            endMarker?.setMap(null);
            container.replaceChildren();
        };
    }, [steps, focus, start, end, hasPath, mapPanel, startLabel, endLabel, startTitle, endTitle, bindMap]);

    if (!hasPath) return <>
        <p>{t("noMapPath")}</p>
        {createPortal(<RouteOverview start={start} end={end} />, mapPanel)}
    </>;

    return createPortal(
        <figure className="route-map-figure">
            <div ref={mapRef} aria-label={t("transitMap")}
                className="route-map-canvas" />
            <figcaption>
                {focus !== null && <button type="button" className="leg-reset" onClick={onReset}>{t("fullRoute")}</button>}
                <div className="route-legend">
                    {Array.from(legend, ([label, step]) => (
                        <LegendItem key={label} label={label} color={transitColor(step)}
                            dashed={step.properties.type === "WALKING"} />
                    ))}
                </div>
            </figcaption>
        </figure>, mapPanel
    );
}
