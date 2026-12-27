import type { Plan } from "../history/itineraries.ts";
import type { Stop } from "./schedule.ts";
import type { Entry } from "../journal/deviceJournal.ts";

export function tripEntry(plan: Plan, points: (Stop & { address?: string | null })[], today: string, title: string): Entry | null {
    const byKey = new Map(points.map(p=>[p.key,p]));
    const visited = (plan.visited ?? []).map(key=>byKey.get(key));
    if (!visited.length || visited.some(p=>!p)) return null;
    const stops = visited.filter(p=>p!=null);
    return {
        id:"new",date:plan.date || today,title:plan.name || title,
        note:stops.map(p=>p.name).join(" → "),
        walk_points:stops.map(p=>({name:p.name,lat:p.latitude,lng:p.longitude,address:p.address ?? undefined})),
    };
}
