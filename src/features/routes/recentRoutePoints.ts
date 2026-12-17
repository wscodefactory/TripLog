import type { RoutePoint } from "./RoutePointSearch";

export function pointKey(point: RoutePoint) {
    if (point.kind === "address") return "address:" + point.name + ":" + (point.lot ?? "");
    return point.latitude.toFixed(6) + "," + point.longitude.toFixed(6);
}

export function isPoint(value: unknown): value is RoutePoint {
    if (!value || typeof value !== "object") return false;
    const p = value as RoutePoint;
    return !!p.name && typeof p.name === "string" && !p.isCurrentLocation &&
        Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90 &&
        Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180 &&
        (p.kind == null || ["place", "address", "pin"].includes(p.kind)) &&
        [p.address, p.category, p.road, p.lot, p.building].every(field => field == null || typeof field === "string");
}

export function addRecentPoint(current: RoutePoint[], point: RoutePoint) {
    if (!isPoint(point)) return current;
    return [point, ...current.filter(other => pointKey(other) !== pointKey(point))].slice(0, 6);
}

export function readRecentPoints(key: string): RoutePoint[] {
    try {
        const value = JSON.parse(localStorage.getItem(key) ?? "[]");
        return Array.isArray(value) ? value.filter(isPoint).slice(0, 6) : [];
    } catch {
        return [];
    }
}

export function saveRecentPoints(key: string, points: RoutePoint[]) {
    try {
        if (points.length) localStorage.setItem(key, JSON.stringify(points));
        else localStorage.removeItem(key);
    } catch {
        // 저장소를 차단한 환경에서도 현재 화면에서는 다시 선택할 수 있어요.
    }
}
