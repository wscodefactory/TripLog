import { useState } from "react";
import { useLanguage } from "../../i18n/useLanguage";
import type { Plan, PlanAction } from "../history/itineraries";
import { lengthMeters, shorterRoute } from "./optimize";
import type { Stop } from "./schedule";

export function RouteSuggestion({points,plan,change}:{points:Stop[];plan:Plan;change:(action:PlanAction)=>void}) {
    const {t,language}=useLanguage();
    const [next,setNext]=useState<Stop[]>();
    const before=lengthMeters(points);
    const after=next ? lengthMeters(next) : before;
    const format=(meters:number)=>Math.round(meters).toLocaleString(language)+" m";
    return <details className="trip-tool" onToggle={e=>{
        if (e.currentTarget.open) setNext(shorterRoute(points,plan.visited ?? []));
    }}>
        <summary>{t("suggestOrder")}</summary>
        <p>{t("orderHint")}</p>
        {next && (after+1<before ? <>
            <strong>{format(before)} → {format(after)} · {t("shorterBy",{distance:format(before-after)})}</strong>
            <p>{next.map(p=>p.name).join(" → ")}</p>
            <button onClick={()=>change({type:"order",before:plan.keys,keys:next.map(p=>p.key)})}>{t("applyOrder")}</button>
        </> : <p>{t("keepOrder")}</p>)}
    </details>;
}
