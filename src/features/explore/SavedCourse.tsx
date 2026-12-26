import { useContext, useState } from "react";
import { useLanguage } from "../../i18n/useLanguage";
import { RouteDestinationContext } from "../routes/RouteDestinationContext";
import { useLocations } from "./useLocations";
import { catalogText } from "../../i18n/catalogText";
import JournalRouteMap from "../journal/JournalRouteMap";
import { placeKey, type Place } from "./catalog";

export default function SavedCourse({ userId, places }: { userId: string; places: Place[] }) {
    const { t, language } = useLanguage();
    const [open, setOpen] = useState(false);
    const locations = useLocations(places, open);
    const choose = useContext(RouteDestinationContext);
    const storage = "triplog:course:" + userId;
    const [failed, setFailed] = useState(false);
    const [keys, setKeys] = useState<string[]>(() => {
        try {
            const value = JSON.parse(localStorage.getItem(storage) ?? "[]");
            return Array.isArray(value) ? [...new Set(value.filter(k => typeof k === "string"))] : [];
        } catch { return []; }
    });
    const available = places.map(locations.locate).flatMap(p => p.latitude == null || p.longitude == null ? [] : [{
        key: placeKey(p), name: catalogText(p, language).name, latitude: p.latitude, longitude: p.longitude, businessHours: p.business_hours,
    }]);
    const points = keys.flatMap(key => available.filter(p => p.key === key));
    const order = points.map(p => p.key);

    function save(next: string[]) {
        setKeys(next);
        try { localStorage.setItem(storage, JSON.stringify(next)); setFailed(false); }
        catch { setFailed(true); }
    }
    function move(index: number, to: number) {
        const next = [...keys];
        to = keys.indexOf(order[to]);
        index = keys.indexOf(order[index]);
        next.splice(to, 0, ...next.splice(index, 1));
        save(next);
    }
    return <details className="trip-tool" onToggle={e => setOpen(e.currentTarget.open)}>
        <summary>{t("myCourse")} · {open ? points.length : keys.length}</summary>
        <p>{t("courseHint")}</p>
        {locations.busy && <p role="status">{t("searchingPlaces")}</p>}
        {locations.failed && <p role="status">{t("partialLocations")}</p>}
        <select disabled={locations.busy} value="" aria-label={t("addCourseStop")} onChange={e => save([...keys, e.target.value])}>
            <option value="" disabled>{t("addCourseStop")}</option>
            {available.filter(p => !order.includes(p.key)).map(p =>
                <option key={p.key} value={p.key}>{p.name}</option>)}
        </select>
        {failed && <p role="alert">{t("journalStorageFull")}</p>}
        {!locations.busy && points.map((p, i) => <div className="trip-row" key={p.key}>
            <strong>{i + 1}. {p.name}</strong>
            <button disabled={!i} aria-label={t("journalMoveEarlier")} onClick={() => move(i, i - 1)}>↑</button>
            <button disabled={i === points.length - 1} aria-label={t("journalMoveLater")} onClick={() => move(i, i + 1)}>↓</button>
            <button aria-label={t("removeCondition", {value: p.name})} onClick={() => save(keys.filter(k => k !== p.key))}>×</button>
            {i > 0 && choose && <button onClick={() => choose(p, points[i - 1])}>{i} → {i + 1} · {t("directions")}</button>}
        </div>)}
        {points.length > 0 && <JournalRouteMap key={order.join(",")} stops={points.map(p => ({lat: p.latitude, lng: p.longitude, name: p.name}))} />}
    </details>;
}
