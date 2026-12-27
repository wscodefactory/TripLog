import {validKey, type Plan} from "../history/itineraries.ts";

// Fragment links carry a snapshot, never an account identifier or visit history.
export function shareHash(plan: Plan) {
    const stops = plan.keys.map(k=> (k.startsWith("restaurants/") ? "r" : "a") + k.split("/")[1]);
    return "#saved?" + new URLSearchParams({trip:stops.join("."),name:plan.name,date:plan.date});
}

export function readShared(params: URLSearchParams) {
    const name = (params.get("name") ?? "").trim();
    const date = params.get("date") ?? "";
    const stops = (params.get("trip") ?? "").split(".");
    if (stops.length > 2000 || !stops.every(k=>/^[ar][1-9]\d{0,18}$/.test(k)) || name.length>60 ||
        (date && (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
            new Date(date).toISOString().slice(0,10)!==date))) return null;
    const keys = stops.map(k=>(k[0]==="a" ? "attractions/" : "restaurants/")+k.slice(1));
    if (new Set(keys).size!==keys.length || !keys.every(k=>validKey.test(k))) return null;
    return {name,date,keys};
}
