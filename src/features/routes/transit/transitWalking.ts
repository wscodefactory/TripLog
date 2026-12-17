import type { TransitStep } from "./TransitRouteMap";

// 노선 상세에는 환승 도보만 있고 첫 정류장까지와 하차 후의 이동은 총 거리에만 포함되기도 해요.
export function transitWalkingMeters(total: number, steps: Pick<TransitStep, "properties">[]) {
    if (!steps.length || !Number.isFinite(total) || total < 0) return null;
    let ride = 0;
    let explicit = 0;
    for (const { properties: { type, distance } } of steps) {
        if (!Number.isFinite(distance) || distance < 0) return null;
        if (type === "WALKING") explicit += distance;
        else if (type === "BUS" || type === "SUBWAY") ride += distance;
        else return null;
    }
    if (ride > total + steps.length) return null;
    const meters = Math.max(explicit, total - ride);
    return meters > 0 || steps.some(s => s.properties.type === "WALKING") ? Math.round(meters) : null;
}
