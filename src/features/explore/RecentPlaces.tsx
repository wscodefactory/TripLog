import {useEffect, useState} from "react";
import { useLanguage } from "../../i18n/useLanguage";
import { placeKey, type Place } from "./catalog";

function read(key:string): string[] {
    try {
        const ids = JSON.parse(localStorage.getItem(key) ?? "[]");
        return Array.isArray(ids) ? ids.filter(id => typeof id === "string").slice(0,8) : [];
    } catch {return [];}
}

export default function RecentPlaces({userId,places,current}: {
    userId: string | null; places?: Place[]; current?: string;
}) {
    const {t} = useLanguage();
    const storage = "triplog:recent:" + (userId ?? "guest");
    const [recent,setRecent] = useState(() => read(storage));
    const [failed,setFailed] = useState(false);
    useEffect(() => {
        if (!current) return;
        const updated = [current,...read(storage).filter(id => id !== current)].slice(0,8);
        try {localStorage.setItem(storage, JSON.stringify(updated));} catch { /* Optional history */ }
    },[current,storage]);
    if (!places) return null;
    const rows = recent.flatMap(id => places.filter(p => placeKey(p) === id));
    if (!rows.length) return null;
    return <section className="trip-tool">
        <div className="trip-row"><strong>{t("recentViews")}</strong>
            <button onClick={() => {
                try { localStorage.removeItem(storage); setRecent([]); }
                catch { setFailed(true); }
            }}>{t("clearQueries")}</button>
        </div>
        {failed && <p role="alert">{t("historySyncFailed")}</p>}
        <div className="trip-row">{rows.map(place =>
            <a className="pill" href={"#detail/"+placeKey(place)} key={placeKey(place)}>{place.name}</a>)}</div>
    </section>;
}
