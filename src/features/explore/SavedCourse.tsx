import { useContext, useState } from "react";
import { useSearchHistory } from "../history/useSearchHistory";
import { useLanguage } from "../../i18n/useLanguage";
import { RouteDestinationContext } from "../routes/RouteDestinationContext";
import { useLocations } from "./useLocations";
import { catalogText } from "../../i18n/catalogText";
import JournalRouteMap from "../journal/JournalRouteMap";
import { placeKey, type Place } from "./catalog";

export default function SavedCourse({ places, catalog }: { places: Place[]; catalog: Place[] }) {
    const { t, language } = useLanguage();
    const [open, setOpen] = useState(false);
    const {course_keys, dispatch, status} = useSearchHistory();
    const keys = course_keys ?? [];
    const saved = new Set(places.map(placeKey));
    const included = new Set([...saved, ...keys]);
    const candidates = catalog.filter(p => included.has(placeKey(p)));
    const locations = useLocations(candidates, open);
    const choose = useContext(RouteDestinationContext);
    const available = candidates.map(locations.locate).flatMap(p => p.latitude == null || p.longitude == null ? [] : [{
        key: placeKey(p), name: catalogText(p, language).name, latitude: p.latitude, longitude: p.longitude, businessHours: p.business_hours,
    }]);
    const points = keys.flatMap(key => available.filter(p => p.key === key));
    const order = points.map(p => p.key);

    function move(index: number, to: number) {
        dispatch({type:"moveStop", key:order[index], target:order[to], after:to > index});
    }
    return <details className="trip-tool" onToggle={e => setOpen(e.currentTarget.open)}>
        <summary>{t("myCourse")} · {keys.length}</summary>
        <p>{t("courseHint")}</p>
        {status === "saving" && <small role="status">{t("saving")}</small>}
        {locations.busy && <p role="status">{t("searchingPlaces")}</p>}
        {locations.failed && <p role="status">{t("partialLocations")}</p>}
        <select disabled={locations.busy || status === "loading" || keys.length >= 2000} value="" aria-label={t("addCourseStop")} onChange={e => dispatch({type:"addStop", key:e.target.value})}>
            <option value="" disabled>{t("addCourseStop")}</option>
            {available.filter(p => saved.has(p.key) && !keys.includes(p.key)).map(p =>
                <option key={p.key} value={p.key}>{p.name}</option>)}
        </select>
        {!locations.busy && keys.filter(key => !order.includes(key)).map(key => {
            const place = candidates.find(p => placeKey(p) === key);
            return <div className="trip-row" key={key}>
                <strong>{place ? catalogText(place, language).name : t("placeNotFound")} · {t("noLocation")}</strong>
                <button onClick={() => dispatch({type:"removeStop", key})}>{t("delete")}</button>
            </div>;
        })}
        {!locations.busy && points.map((p, i) => <div className="trip-row" key={p.key}>
            <strong>{i + 1}. {p.name}</strong>
            <button disabled={!i} aria-label={t("journalMoveEarlier")} onClick={() => move(i, i - 1)}>↑</button>
            <button disabled={i === points.length - 1} aria-label={t("journalMoveLater")} onClick={() => move(i, i + 1)}>↓</button>
            <button aria-label={t("removeCondition", {value: p.name})} onClick={() => dispatch({type:"removeStop", key:p.key})}>×</button>
            {i > 0 && choose && <button onClick={() => choose(p, points[i - 1])}>{i} → {i + 1} · {t("directions")}</button>}
        </div>)}
        {points.length > 0 && <JournalRouteMap key={order.join(",")} stops={points.map(p => ({lat: p.latitude, lng: p.longitude, name: p.name}))} />}
    </details>;
}
