import { useEffect } from "react";
import { useLanguage } from "../../../i18n/useLanguage";
import type { RoutePoint } from "../RoutePointSearch";
import { routePin } from "./routeLines";

export function useRoutePins(map: kakao.maps.Map | null, start: RoutePoint | null, end: RoutePoint | null) {
    const { t } = useLanguage();
    const startTitle = t("startMarker");
    const endTitle = t("endMarker");
    useEffect(() => {
        if (!map) return;
        const origin = start && routePin(map, new kakao.maps.LatLng(start.latitude, start.longitude), startTitle);
        const destination = end && routePin(map, new kakao.maps.LatLng(end.latitude, end.longitude), endTitle, true);
        return () => {
            origin?.setMap(null);
            destination?.setMap(null);
        };
    }, [map, start, end, startTitle, endTitle]);
}
