import { createContext, useCallback, useEffect, useRef, useState } from "react";
import type { RoutePoint } from "../RoutePointSearch";

type BindMap = (map: kakao.maps.Map) => () => void;
export const RouteMapContext = createContext<BindMap | null>(null);

type Draft = {
    point: RoutePoint;
    loading: boolean;
    above: boolean;
};

// 메인 지도와 별도 선택 창 모두 핀 좌표를 보존하고 주소만 보충해요.
export function useMapPin({ showDefaultMarker = true } = {}) {
    const [draft, setDraft] = useState<Draft | null>(null);
    const active = useRef<{ map: kakao.maps.Map; marker?: kakao.maps.Marker; timer?: number } | null>(null);

    const clear = useCallback(() => {
        active.current?.marker?.setMap(null);
        window.clearTimeout(active.current?.timer);
        active.current = null;
        setDraft(null);
    }, []);

    useEffect(() => clear, [clear]);

    const choose = useCallback((map: kakao.maps.Map, position: kakao.maps.LatLng) => {
        clear();
        const marker = showDefaultMarker ? new kakao.maps.Marker({ map, position, zIndex: 10 }) : undefined;
        const pin: NonNullable<typeof active.current> = { map, marker };
        active.current = pin;
        const latitude = position.getLat();
        const longitude = position.getLng();
        const point: RoutePoint = {
            kind: "pin", latitude, longitude,
            name: latitude.toFixed(5) + ", " + longitude.toFixed(5),
        };
        const projection = map.getProjection();
        const above = projection.containerPointFromCoords(position).y >
            projection.containerPointFromCoords(map.getCenter()).y + 18;
        const geocoder = kakao.maps.services?.Geocoder;
        setDraft({ point, loading: !!geocoder, above });
        if (!geocoder) return;
        pin.timer = window.setTimeout(() => {
            if (active.current === pin) setDraft({ point, loading: false, above });
        }, 3000);
        new geocoder().coord2Address(longitude, latitude, (items, status) => {
            if (active.current !== pin) return;
            window.clearTimeout(pin.timer);
            const result = status === kakao.maps.services.Status.OK ? items?.[0] : null;
            const road = result?.road_address?.address_name;
            const lot = result?.address?.address_name;
            const address = road || lot;
            setDraft({ point: { ...point, road, lot, address, name: address || point.name }, loading: false, above });
        });
    }, [clear, showDefaultMarker]);

    const bind = useCallback<BindMap>(map => {
        const clicked = (event: kakao.maps.event.MouseEvent) => choose(map, event.latLng);
        kakao.maps.event.addListener(map, "click", clicked);
        return () => {
            kakao.maps.event.removeListener(map, "click", clicked);
            if (active.current?.map === map) clear();
        };
    }, [choose, clear]);

    return { draft, bind, clear, choose };
}
