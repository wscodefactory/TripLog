import { useEffect, useRef, useState } from "react";
import { observeRouteMapSize } from "../routes/observeRouteMapSize";
import { useLanguage } from "../../i18n/LanguageProvider";

export type VisitStop = { lat: number; lng: number; name?: string; memo?: string };

type Props = {
    stops: VisitStop[];
    onAdd?: (lat: number, lng: number) => void;
};

export default function JournalRouteMap({ stops, onAdd }: Props) {
    const { t } = useLanguage();
    const container = useRef<HTMLDivElement>(null);
    const initialStops = useRef(stops);
    const [map, setMap] = useState<kakao.maps.Map | null>(null);
    const maps = typeof kakao === "undefined" ? undefined : kakao.maps;

    useEffect(() => {
        const element = container.current;
        if (!element || !maps) return;
        let disposed = false;
        let disconnect: (() => void) | undefined;
        maps.load(() => {
            if (disposed) return;
            const points = initialStops.current.map(stop => new maps.LatLng(stop.lat, stop.lng));
            const instance = new maps.Map(element, {
                center: points[0] ?? new maps.LatLng(37.5665, 126.978),
                level: points.length ? 4 : 7,
                keyboardShortcuts: true
            });
            if (points.length > 1) {
                const bounds = new maps.LatLngBounds();
                points.forEach(point => bounds.extend(point));
                instance.setBounds(bounds);
            }
            disconnect = observeRouteMapSize(element, instance, () => {});
            setMap(instance);
        });
        return () => {
            disposed = true;
            disconnect?.();
            element.replaceChildren();
        };
    }, [maps]);

    useEffect(() => {
        if (!map || !maps || !onAdd) return;
        function addPoint(event: kakao.maps.event.MouseEvent) {
            onAdd?.(event.latLng.getLat(), event.latLng.getLng());
        }
        maps.event.addListener(map, "click", addPoint);
        return () => maps.event.removeListener(map, "click", addPoint);
    }, [map, maps, onAdd]);

    useEffect(() => {
        if (!map || !maps) return;
        const path = stops.map(stop => new maps.LatLng(stop.lat, stop.lng));
        const line = path.length > 1 ? new maps.Polyline({
            map, path, strokeWeight: 4, strokeColor: "#5944a4", strokeOpacity: 0.85
        }) : null;
        const pins = path.map((position, index) => {
            const badge = document.createElement("span");
            badge.className = "journal-map-pin";
            badge.textContent = String(index + 1);
            return new maps.CustomOverlay({ map, position, content: badge, yAnchor: 0.5 });
        });
        return () => {
            line?.setMap(null);
            pins.forEach(pin => pin.setMap(null));
        };
    }, [map, maps, stops]);

    if (!maps) return <p role="status">{t("journalMapUnavailable")}</p>;
    return <div ref={container} className="journal-route-map" tabIndex={0} aria-label={t("journalMapLabel")}/>;
}
