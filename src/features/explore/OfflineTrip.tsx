import {useLanguage} from "../../i18n/useLanguage";
import {catalogText} from "../../i18n/catalogText";
import type {Plan} from "../history/itineraries";
import {weekdays} from "../restaurants/Restaurant";
import {placeKey, type Place} from "./catalog";
import {clock,schedule,type Stop} from "./schedule";
import {offlinePage} from "./offline";

export function OfflineTrip({plan,points,places}:{plan:Plan;points:Stop[];places:Place[]}) {
    const {t,language}=useLanguage();
    function download() {
        const complete=points.length===plan.keys.length;
        const times=new Map(schedule(plan,points).map(row=>[row.key,row]));
        const byId=new Map(places.map(p=>[placeKey(p),catalogText(p,language)]));
        const rows=plan.keys.map(key=>{
            const p=byId.get(key);
            const row=times.get(key);
            const notes:string[]=[];
            if (p?.address) notes.push(p.address);
            if (p?.phone) notes.push(t("phone")+" · "+p.phone);
            if (p?.opening_hours) notes.push(t("attractionHours")+" · "+p.opening_hours);
            if (p?.closed_days) notes.push(t("attractionClosedDays")+" · "+p.closed_days);
            if (p?.business_hours) {
                for (const {key:day} of weekdays) {
                    const h=p.business_hours[day];
                    if (!h) continue;
                    notes.push(t(`businessDay_${day}`)+" · "+(h.closed ? t("businessRegularDayOff") :
                        h.open+"–"+h.close+(h.break_start ? " · "+t("businessBreakTime")+" "+h.break_start+"–"+h.break_end : "")+
                        (h.last_order ? " · "+t("businessLastOrder")+" "+h.last_order : "")));
                }
            }
            if (row) notes.push(row.latitude.toFixed(6)+", "+row.longitude.toFixed(6));
            const time=complete && row ? clock(row.arrival)+" – "+clock(row.end)+" · "+t("stayMins")+" "+row.stay+
                (row.leg ? " · "+t("travelMins")+" "+row.travel : "") : "";
            return {name:p?.name ?? t("placeNotFound"),time,notes};
        });
        const title=plan.name || t("myCourse");
        const info=t("offlineAsOf",{date:new Date().toLocaleString(language)})+(complete ? "" : " "+t("partialLocations"));
        const html=offlinePage(language,title,plan.date,info,rows);
        const url=URL.createObjectURL(new Blob([html],{type:"text/html;charset=utf-8"}));
        const a=document.createElement("a");
        a.href=url;
        a.download="TripLog-"+title.replace(/[^\p{L}\p{N} _-]/gu,"_")+".html";
        a.click();
        window.setTimeout(()=>URL.revokeObjectURL(url),60000);
    }
    return <div className="trip-row">
        <button onClick={download}>{t("downloadTrip")}</button>
        <small>{t("offlineHint")}</small>
    </div>;
}
