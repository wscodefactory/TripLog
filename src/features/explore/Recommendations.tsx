import type {ReactNode} from "react";
import {useLanguage} from "../../i18n/useLanguage";
import {catalogText} from "../../i18n/catalogText";
import {filterOptionLabel} from "../../i18n/filterOptionLabels";
import {plansFor} from "../history/itineraries";
import {useSearchHistory} from "../history/useSearchHistory";
import {placeKey, type CatalogPlace, type Place} from "./catalog";
import PlaceCard from "./PlaceCard";
import {recommend} from "./recommend";

export function Recommendations({places,saved,favorite}:{
    places:CatalogPlace[];saved:Map<string,number>;favorite:(p:Place)=>ReactNode;
}) {
    const {language,t}=useLanguage();
    const {course_keys,itineraries,recent_places,status}=useSearchHistory();
    if (status==="loading") return null;
    const visited=new Set(plansFor(itineraries,course_keys).flatMap(p=>p.visited ?? []));
    const picks=recommend(places,new Set(saved.keys()),visited,new Set(recent_places ?? []));
    if (!picks.length) return null;
    return <section className="trip-tool trip-picks" aria-label={t("yourPicks")}>
        <h2>{t("yourPicks")}</h2>
        <p>{t("picksHint")}</p>
        <div className="place-grid">{picks.map(({place,region,category})=>{
            const shown=catalogText(place,language);
            const tags=[region,category].flatMap(v=>v ? [filterOptionLabel(v,language)] : []);
            return <div key={placeKey(place)}>
                <small>{t("pickReason",{tags:tags.join(" · ")})}</small>
                <PlaceCard place={shown} favorite={favorite(shown)}/>
            </div>;
        })}</div>
    </section>;
}
