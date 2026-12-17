import { useLanguage } from "../../i18n/useLanguage";
import { Icon } from "../../components/ui/Icons";
import { RouteMapContext } from "./map/useMapPin";
import { useContext, useEffect, useRef, useState } from "react";
import { useRoutePins } from "./map/useRoutePins";
import { observeRouteMapSize } from "./map/observeRouteMapSize";
import type { RoutePoint } from "./RoutePointSearch";

type Props = { start: RoutePoint | null; end: RoutePoint | null };

export default function RouteOverview({ start, end }: Props) {
    const { t } = useLanguage();
    const bindMap = useContext(RouteMapContext);
    const container = useRef<HTMLDivElement>(null);
    const maps = typeof kakao === "undefined" ? undefined : kakao.maps;
    const [map, setMap] = useState<kakao.maps.Map | null>(null);
    useRoutePins(map, start, end);
    const point = end ?? start;
    const pointName = point?.isCurrentLocation ? t("currentLocation") : point?.name;
    useEffect(() => {
        const element = container.current;
        if (!maps || !element) return;
        let disposed = false;
        maps.load(() => {
            if (disposed) return;
            setMap(new maps.Map(element, { center: new maps.LatLng(37.5665, 126.978), level: 7 }));
        });
        return () => {
            disposed = true;
            element.replaceChildren();
        };
    }, [maps]);

    useEffect(() => {
        const element = container.current;
        if (!map || !maps || !element) return;
        const unbind = bindMap?.(map);
        const center = new maps.LatLng(point?.latitude ?? 37.5665, point?.longitude ?? 126.978);
        let fit = () => map.setCenter(center);
        if (start && end && (start.latitude !== end.latitude || start.longitude !== end.longitude)) {
            const bounds = new maps.LatLngBounds();
            bounds.extend(new maps.LatLng(start.latitude, start.longitude));
            bounds.extend(center);
            fit = () => map.setBounds(bounds, 96, 40, 40, 40);
        } else {
            map.setLevel(point ? 4 : 7);
        }
        fit();
        const stopObserving = observeRouteMapSize(element, map, fit);
        return () => {
            unbind?.();
            stopObserving();
        };
    }, [maps, map, point, start, end, bindMap]);
    return maps ? (
        <div className="route-overview" ref={container} aria-label={t("routeMap")} />
    ) : (
        <div className="map-unavailable">
            <Icon name="map" size={34} />
            <p>{t("mapUnavailable")}</p>
            {pointName && <strong>{pointName}</strong>}
            <a className="pill" href="#places">{t("catalogTitle")} →</a>
        </div>
    );
}
