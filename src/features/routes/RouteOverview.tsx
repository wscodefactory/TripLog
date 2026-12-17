import { useLanguage } from "../../i18n/useLanguage";
import { Icon } from "../../components/ui/Icons";
import { RouteMapContext } from "./map/useMapPin";
import { useContext, useEffect, useRef } from "react";
import { observeRouteMapSize } from "./map/observeRouteMapSize";
import type { RoutePoint } from "./RoutePointSearch";

export default function RouteOverview({ point }: { point: RoutePoint | null }) {
    const { t } = useLanguage();
    const bindMap = useContext(RouteMapContext);
    const container = useRef<HTMLDivElement>(null);
    const maps = typeof kakao === "undefined" ? undefined : kakao.maps;
    const pointName = point?.isCurrentLocation ? t("currentLocation") : point?.name;
    useEffect(() => {
        const element = container.current;
        if (!maps || !element) return;
        let disposed = false;
        let marker: kakao.maps.Marker | undefined;
        let unbind: (() => void) | undefined;
        let stopObserving: (() => void) | undefined;
        maps.load(() => {
            if (disposed) return;
            const center = new maps.LatLng(point?.latitude ?? 37.5665, point?.longitude ?? 126.978);
            const map = new maps.Map(element, { center, level: point ? 4 : 7 });
            unbind = bindMap?.(map);
            if (point) marker = new maps.Marker({ map, position: center, title: pointName });
            stopObserving = observeRouteMapSize(element, map, () => map.setCenter(center));
        });
        return () => {
            disposed = true;
            unbind?.();
            stopObserving?.();
            marker?.setMap(null);
            element.replaceChildren();
        };
    }, [maps, point, pointName, bindMap]);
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
