import type { Plan } from "../history/itineraries.ts";
import { distanceMeters } from "./distance.ts";

export type Stop = { key: string; name: string; latitude: number; longitude: number };
export function clock(min: number) {
    const digits = (n: number) => String(n).padStart(2, "0");
    return (min >= 1440 ? "+" + Math.floor(min/1440) + "d " : "") + digits(Math.floor(min / 60) % 24) + ":" + digits(min % 60);
}
export function schedule(plan: Plan, points: Stop[]) {
    const [hour, minute] = (plan.start || "09:00").split(":").map(Number);
    let time = hour * 60 + minute;
    return points.map((point,i) => {
        const before = points[i - 1];
        const leg = before ? before.key + ">" + point.key : "";
        const estimate = before ? Math.ceil(distanceMeters(before, point) / 75) : 0;
        const travel = leg ? plan.travel?.[leg] ?? estimate : 0;
        const stay = plan.stay?.[point.key] ?? 60;
        const arrival = time + travel;
        time = arrival + stay;
        return { ...point, leg, travel, stay, estimate, arrival, end: time };
    });
}
