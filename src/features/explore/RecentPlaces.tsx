import { useEffect } from "react";
import { useSearchHistory } from "../history/useSearchHistory";
import { useLanguage } from "../../i18n/useLanguage";
import { placeKey, type Place } from "./catalog";

export default function RecentPlaces({userId,places,current}: {
    userId: string | null; places?: Place[]; current?: string;
}) {
    const {t} = useLanguage();
    const {recent_places, dispatch} = useSearchHistory();
    useEffect(() => {
        if (current) dispatch({type:"viewPlace", key:current});
    }, [current, dispatch]);
    if (!places) return null;
    const rows = (recent_places ?? []).flatMap(id => places.filter(p => placeKey(p) === id));
    if (!rows.length) return null;
    return <section className="trip-tool">
        <div className="trip-row"><strong>{t(userId ? "accountRecentViews" : "recentViews")}</strong>
            <button onClick={() => dispatch({type:"clearPlaces"})}>{t("clearQueries")}</button>
        </div>
        <div className="trip-row">{rows.map(place =>
            <a className="pill" href={"#detail/"+placeKey(place)} key={placeKey(place)}>{place.name}</a>)}</div>
    </section>;
}
