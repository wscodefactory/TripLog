import {useState} from "react";
import {catalogText} from "../../i18n/catalogText";
import {useLanguage} from "../../i18n/useLanguage";
import {useSearchHistory} from "../history/useSearchHistory";
import {plansFor, type Plan} from "../history/itineraries";
import {placeKey, type Place} from "./catalog";
import {shareHash,readShared} from "./sharePlan";

export function ShareTrip({plan}:{plan:Plan}) {
    const {t}=useLanguage();
    const [copied,setCopied]=useState("");
    const link=location.origin + location.pathname + shareHash(plan);
    return <details className="trip-tool">
        <summary>{t("shareTrip")}</summary>
        <p>{t("shareTripHint")}</p>
        <div className="trip-row">
            <input readOnly value={link} aria-label={t("shareTrip")} onFocus={e=>e.currentTarget.select()}/>
            <button onClick={async()=>{
                try {await navigator.clipboard.writeText(link);setCopied(link);}
                catch {setCopied("manual");}
            }}>{t("copyTripLink")}</button>
            <span role="status">{copied===link ? t("linkDone") : copied==="manual" ? t("manualLink") : ""}</span>
        </div>
    </details>;
}

export function SharedTrip({params, catalog, member}:{params:URLSearchParams;catalog:Place[];member:boolean}) {
    const {t,language}=useLanguage();
    const {dispatch, status, itineraries,course_keys}=useSearchHistory();
    const trip=readShared(params);
    const [added,setAdded]=useState("");
    if(!trip) return <p role="alert">{t("badTrip")}</p>;
    const byKey=new Map(catalog.map(p=>[placeKey(p),p]));
    const complete=trip.keys.every(key=>byKey.has(key));
    const full=plansFor(itineraries,course_keys).length>=100;
    return <section className="trip-tool">
        <h2>{trip.name || t("shareTrip")} · {trip.date}</h2>
        <ol>{trip.keys.map(key=>{
            const place=byKey.get(key);
            return <li key={key}>{place ? <a href={"#detail/"+key}>{catalogText(place,language).name}</a> : t("placeNotFound")}</li>;
        })}</ol>
        {!member ? <p>{t("reopenTrip")} <a href="#account">{t("signIn")}</a></p> :
            added ? <p role="status">{status==="ready" ? t("tripAdded") : status==="error" ? t("historySyncFailed") : t("saving")}</p> :
            full ? <p>{t("tripFull")}</p> :
            <button disabled={!complete || status!=="ready"} onClick={()=>{
                const id=crypto.randomUUID();
                dispatch({type:"plan",id,action:{type:"create",plan:{...trip,id,name:trip.name || t("shareTrip")}}});
                setAdded(id);
            }}>{t("addShared")}</button>}
    </section>;
}
