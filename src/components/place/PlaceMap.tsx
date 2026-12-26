import { useLanguage } from "../../i18n/useLanguage";
import { useContext, useEffect, useRef, useState } from "react";
import { RouteDestinationContext } from "../../features/routes/RouteDestinationContext";

import type { BusinessHours } from "../../features/restaurants/Restaurant";

export type MappedPlace = {
    business_hours?: BusinessHours | null;
    name: string;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
};

export default function PlaceMap({ place }: { place: MappedPlace }) {
    const { t } = useLanguage();
    const { name, address, latitude, longitude } = place;
    const mapRef = useRef<HTMLDivElement>(null);
    const chooseDestination = useContext(RouteDestinationContext);
    const [point, setPoint] = useState(() => {
        if (latitude == null || longitude == null) return null;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
        if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
        return { latitude, longitude };
    });
    const [addressNotFound, setAddressNotFound] = useState(false);
    const maps = typeof kakao === "undefined" ? undefined : kakao.maps;

    useEffect(() => {
        if (!maps || point || !address) return;
        let cancelled = false;
        maps.load(() => {
            if (cancelled) return;
            new maps.services.Geocoder().addressSearch(address, (results, status) => {
                if (cancelled) return;
                const first = results[0];
                if (status === maps.services.Status.OK && first) {
                    setPoint({ latitude: Number(first.y), longitude: Number(first.x) });
                } else {
                    setAddressNotFound(true);
                }
            });
        });
        return () => { cancelled = true; };
    }, [maps, point, address]);

    useEffect(() => {
        const container = mapRef.current;
        if (!maps || !container || !point) return;
        let cancelled = false;
        let marker: kakao.maps.Marker | undefined;
        maps.load(() => {
            if (cancelled) return;
            const position = new maps.LatLng(point.latitude, point.longitude);
            const map = new maps.Map(container, { center: position, level: 3 });
            marker = new maps.Marker({ map, position, title: name });
        });
        return () => {
            cancelled = true;
            marker?.setMap(null);
            container.replaceChildren();
        };
    }, [maps, point, name]);

    if (!point && !address) return <p>{t("noLocation")}</p>;
    return (
        <section aria-label={t("locationOf", { name })}>
            {point && chooseDestination && (
                <button type="button" onClick={() => chooseDestination({ ...point, name, businessHours: place.business_hours })}>{t("directionsHere")}</button>
            )}
            {!maps && <p role="status">{t("mapUnavailable")}</p>}
            {maps && !point && (
                <p role="status">{t(addressNotFound ? "addressNotFound" : "locatingAddress")}</p>
            )}
            {maps && point && <div ref={mapRef} style={{ width: "100%", height: 280 }} />}
        </section>
    );
}
