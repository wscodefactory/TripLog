import { useMemo, useState } from "react";
import { useLanguage } from "../../i18n/useLanguage";
import { catalogText } from "../../i18n/catalogText";
import { getBusinessStatus } from "../restaurants/hours/getBusinessStatus";
import { useCollection } from "./catalog";
import { useLocations, type AddressPoint } from "./useLocations";
import { distanceMeters } from "./distance";
import { coverPhoto } from "../../utils/place/placePhoto";

export default function NearFood({place, at}: {place: AddressPoint; at?: Date}) {
    const {language, t} = useLanguage();
    const [open, setOpen] = useState(false);
    const food = useCollection("restaurants", "", open);
    const origin = useLocations([place], open);
    const point = origin.locate(place);
    const center = useMemo(() => point.latitude != null && point.longitude != null
        ? {latitude: point.latitude, longitude: point.longitude} : null, [point.latitude, point.longitude]);
    const candidates = at ? food.places.filter(p => getBusinessStatus(p.business_hours ?? null, at) === "open") : food.places;
    const nearby = useLocations(candidates, open && !!center, center);
    const rows = candidates.map(nearby.locate)
        .map(p => ({place: catalogText(p, language), meters: distanceMeters(point,p)}))
        .filter(row => row.meters <= 3000).sort((a,b) => a.meters-b.meters).slice(0,3);
    const loading = origin.busy || nearby.busy || food.status === "loading";
    return <details className="trip-tool" onToggle={e => setOpen(e.currentTarget.open)}>
        <summary>{t(at ? "openOnArrival" : "nearFood")} · 3 km</summary>
        {open && <section className="related-places">
            {loading ? <p role="status">{t("searchingPlaces")}</p> :
                !center || food.status === "error" ? <p>{t("addressNotFound")}</p> :
                !rows.length && <p>{t("noPlacesFound")}</p>}
            <div>{rows.map(({place:p,meters}) => <a href={"#detail/restaurants/"+p.id} key={p.id}>
                {coverPhoto(p) && <img loading="lazy" src={coverPhoto(p) || undefined} alt="" />}
                <span>{p.name} · {Math.round(meters)} m</span>
            </a>)}</div>
            {nearby.failed && <small>{t("partialLocations")}</small>}
        </section>}
    </details>;
}
