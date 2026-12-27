import { OfflineTrip } from "./OfflineTrip";
import { CreateTripEntry } from "./CreateTripEntry";
import { RouteSuggestion } from "./RouteSuggestion";
import { ShareTrip } from "./SharedTrip";
import { Timetable } from "./Timetable";
import { plansFor, type PlanAction } from "../history/itineraries";
import { useContext, useState } from "react";
import { useSearchHistory } from "../history/useSearchHistory";
import { useLanguage } from "../../i18n/useLanguage";
import { RouteDestinationContext } from "../routes/RouteDestinationContext";
import { useLocations } from "./useLocations";
import { catalogText } from "../../i18n/catalogText";
import JournalRouteMap from "../journal/JournalRouteMap";
import { placeKey, type Place } from "./catalog";

export default function SavedCourse({ owner, places, catalog }: { owner: string; places: Place[]; catalog: Place[] }) {
    const { t, language } = useLanguage();
    const [open, setOpen] = useState(false);
    const {course_keys, itineraries, dispatch, status} = useSearchHistory();
    const [selected, select] = useState("main");
    const [edit, setEdit] = useState<"new" | "edit" | null>(null);
    const plans = plansFor(itineraries, course_keys);
    const plan = plans.find(p => p.id === selected) ?? plans[0];
    const keys = plan.keys;
    const change = (action: PlanAction) => dispatch({ type: "plan", id: plan.id, action });
    const saved = new Set(places.map(placeKey));
    const included = new Set([...saved, ...keys]);
    const candidates = catalog.filter(p => included.has(placeKey(p)));
    const locations = useLocations(candidates, open);
    const choose = useContext(RouteDestinationContext);
    const available = candidates.map(locations.locate).flatMap(p => p.latitude == null || p.longitude == null ? [] : [{
        key: placeKey(p), name: catalogText(p, language).name, address: p.address ?? undefined, latitude: p.latitude, longitude: p.longitude, businessHours: p.business_hours,
    }]);
    const points = keys.flatMap(key => available.filter(p => p.key === key));
    const done = new Set(plan.visited);
    const nextStop = points.find(p => !done.has(p.key));
    const previous = points.find(p => p.key === plan.visited?.at(-1));
    const order = points.map(p => p.key);

    function move(index: number, to: number) {
        change({type:"moveStop", key:order[index], target:order[to], after:to > index});
    }
    return <details className="trip-tool" onToggle={e => setOpen(e.currentTarget.open)}>
        <summary>{t("myCourse")} · {keys.length}</summary>
        <div className="trip-row">
            <select aria-label={t("myCourse")} value={plan.id} onChange={e => { select(e.target.value); setEdit(null); }}>
                {plans.map(p => <option key={p.id} value={p.id}>{p.name || t("basePlan")} {p.date}</option>)}
            </select>
            <button disabled={status === "loading" || plans.length >= 100} onClick={() => setEdit("new")}>＋ {t("newPlan")}</button>
            <button disabled={status === "loading"} onClick={() => setEdit("edit")}>{t("planEdit")}</button>
            {plan.id !== "main" && <button onClick={() => {
                if (confirm(t("planDelete", {name:plan.name}))) {
                    change({type:"delete"}); select("main"); setEdit(null);
                }
            }}>{t("delete")}</button>}
        </div>
        {edit && <form className="trip-row" key={plan.id + edit} onSubmit={e => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const name = String(data.get("name")).trim();
            const date = String(data.get("date"));
            if (!name) return;
            if (edit === "new") {
                const id = crypto.randomUUID();
                change({type:"create", plan:{id,name,date,keys:[]}});
                select(id);
            } else change({type:"rename", name, date});
            setEdit(null);
        }}>
            <input name="name" aria-label={t("planName")} placeholder={t("planName")} required pattern=".*\S.*" maxLength={60}
                defaultValue={edit === "edit" ? plan.name || t("basePlan") : ""}/>
            <input type="date" name="date" aria-label={t("planDate")} defaultValue={edit === "edit" ? plan.date : ""}/>
            <button>{t("planSave")}</button>
            <button type="button" onClick={() => setEdit(null)}>{t("planCancel")}</button>
        </form>}
        <p>{t("courseHint")}</p>
        {status === "saving" && <small role="status">{t("saving")}</small>}
        {locations.busy && <p role="status">{t("searchingPlaces")}</p>}
        {locations.failed && <p role="status">{t("partialLocations")}</p>}
        <select disabled={locations.busy || status === "loading" || keys.length >= 2000} value="" aria-label={t("addCourseStop")} onChange={e => change({type:"addStop", key:e.target.value})}>
            <option value="" disabled>{t("addCourseStop")}</option>
            {available.filter(p => saved.has(p.key) && !keys.includes(p.key)).map(p =>
                <option key={p.key} value={p.key}>{p.name}</option>)}
        </select>
        {!locations.busy && keys.length > 0 && <div className="trip-row">
            <strong>{t("visitedStops")} · {done.size}/{keys.length}</strong>
            <progress value={done.size} max={keys.length} aria-label={t("visitedStops")} />
            {nextStop && choose && <button onClick={()=>choose(nextStop, previous)}>
                {t("nextDirections")} · {nextStop.name}
            </button>}
            {done.size === keys.length && <span>{t("tripComplete")}</span>}
        </div>}
        {!locations.busy && keys.filter(key => !order.includes(key)).map(key => {
            const place = candidates.find(p => placeKey(p) === key);
            return <div className="trip-row" key={key}>
                <strong>{place ? catalogText(place, language).name : t("placeNotFound")} · {t("noLocation")}</strong>
                <button onClick={() => change({type:"removeStop", key})}>{t("delete")}</button>
            </div>;
        })}
        {!locations.busy && points.map((p, i) => <div className="trip-row" key={p.key}>
            <strong>{i + 1}. {p.name}</strong>
            <label><input type="checkbox" checked={done.has(p.key)} aria-label={p.name+" "+t("visitedStops")}
                onChange={e=>change({type:"visit",key:p.key,done:e.target.checked})}/> {t("visitedStops")}</label>
            <button disabled={!i} aria-label={t("journalMoveEarlier")} onClick={() => move(i, i - 1)}>↑</button>
            <button disabled={i === points.length - 1} aria-label={t("journalMoveLater")} onClick={() => move(i, i + 1)}>↓</button>
            <button aria-label={t("removeCondition", {value: p.name})} onClick={() => change({type:"removeStop", key:p.key})}>×</button>
            {i > 0 && choose && <button onClick={() => choose(p, points[i - 1])}>{i} → {i + 1} · {t("directions")}</button>}
        </div>)}
        {!locations.busy && done.size>0 && <CreateTripEntry owner={owner} plan={plan} points={points}/>}
        {!locations.busy && points.length===keys.length && points.length>=3 &&
            <RouteSuggestion key={JSON.stringify([plan.id,keys,plan.visited,language])} points={points} plan={plan} change={change}/>}
        {!locations.busy && keys.length>0 && <OfflineTrip plan={plan} points={points} places={candidates}/>}
        {!!keys.length && <ShareTrip plan={plan} />}
        {!locations.busy && points.length === keys.length && <Timetable plan={plan} points={points} change={change} />}
        {points.length > 0 && <JournalRouteMap key={order.join(",")} stops={points.map(p => ({lat: p.latitude, lng: p.longitude, name: p.name}))} />}
    </details>;
}
