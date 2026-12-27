import { useLanguage } from "../../i18n/useLanguage";
import type { Plan, PlanAction } from "../history/itineraries";
import { clock, schedule, type Stop } from "./schedule";

export function Timetable({plan, points, change}: {plan: Plan; points: Stop[]; change: (action: PlanAction) => void}) {
    const {t} = useLanguage();
    const rows = schedule(plan, points);
    if (!rows.length) return null;
    return <details className="trip-tool">
        <summary>{t("timetable")} · {plan.start || "09:00"} – {clock(rows[rows.length - 1].end)}</summary>
        <p>{t("scheduleHint")}</p>
        <form key={JSON.stringify([plan.id,plan.keys,plan.stay,plan.travel,plan.start])} onSubmit={e=>{
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const stay: Record<string,number> = {}, travel: Record<string,number> = {};
            for (const row of rows) {
                stay[row.key] = Number(form.get(row.key));
                if (row.leg && form.get(row.leg) !== "") travel[row.leg] = Number(form.get(row.leg));
            }
            change({type:"schedule", start:String(form.get("start")), stay, travel});
        }}>
            <label>{t("planStart")} <input type="time" name="start" required defaultValue={plan.start || "09:00"}/></label>
            {rows.map(row=><div className="trip-row" key={row.key}>
                <strong>{row.name} · {clock(row.arrival)} – {clock(row.end)}</strong>
                {row.leg && <label>{t("travelMins")} <input type="number" name={row.leg} style={{width:92}}
                    min={0} max={10080} placeholder={String(row.estimate)} defaultValue={plan.travel?.[row.leg]}/></label>}
                <label>{t("stayMins")} <input type="number" name={row.key} style={{width:92}} required
                    min={0} max={1440} defaultValue={row.stay}/></label>
            </div>)}
            <button>{t("applySchedule")}</button>
        </form>
    </details>;
}
