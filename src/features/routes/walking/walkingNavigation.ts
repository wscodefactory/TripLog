import type { RoutePoint } from "../RoutePointSearch";
import { findWalkingTurns, type WalkingTurn } from "./walkingTurns.ts";

export type GuidanceState = "idle" | "waiting" | "offPath" | "tracking";
export type WalkingMapPoint = { lat: number; lon: number; approximateNext?: boolean };
export type WalkingProgress = {
    path: WalkingMapPoint[];
    // 정수는 경로 지점 번호, 소수 부분은 다음 지점까지 걸어간 비율이에요.
    position: number;
    remainingMeters: number;
    distanceFromRoute: number;
    destinationMeters?: number;
    turns: WalkingTurn[];
    nextTurnIndex: number;
};
export type WalkingRoute = { distance: number; points: WalkingMapPoint[] };
export type WalkingAccess = { startMeters: number; endMeters: number };
export type WalkingResult = {
    count: number;
    provider?: "osrm-foot";
    disconnected?: boolean;
    startId?: string | null;
    endId?: string | null;
    route: WalkingRoute | null;
    alternatives?: WalkingRoute[];
    nearbyAccess?: WalkingAccess;
    entrance?: RoutePoint;
};

export async function fetchWalkingRoute(
    start: Pick<RoutePoint, "latitude" | "longitude">,
    end: RoutePoint,
    signal?: AbortSignal,
): Promise<WalkingResult> {
    const response = await fetch("/api/walking/walkways", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ start, end }),
        signal,
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message ?? "도보 경로를 불러오지 못했어요.");
    return result;
}

const metersPerDegree = Math.PI * 6371000 / 180;

export function distanceBetweenPoints(a: WalkingMapPoint, b: WalkingMapPoint) {
    const longitudeScale = metersPerDegree * Math.cos((a.lat + b.lat) * Math.PI / 360);
    return Math.hypot((b.lon - a.lon) * longitudeScale, (b.lat - a.lat) * metersPerDegree);
}

export function estimateWalk(route: WalkingRoute, access?: WalkingAccess | null, progress?: WalkingProgress | null) {
    const start = access?.startMeters ?? 0;
    const end = access?.endMeters ?? 0;
    const total = route.distance + start + end;
    if (!progress || progress.path !== route.points) return { total, remaining: total, percent: null };
    // 보행로 양끝에서만 실제 위치와 입구 사이의 거리를 보정해요.
    const before = progress.position === 0 ? progress.distanceFromRoute : 0;
    const atEnd = progress.position >= route.points.length - 1;
    const after = atEnd ? (progress.destinationMeters ?? end) : end;
    const remaining = atEnd ? after : before + progress.remainingMeters + after;
    const percent = total > 0 ? Math.max(0, Math.min(100, Math.floor(100 * (1 - remaining / total)))) : 100;
    return { total, remaining, percent };
}

export function walkingSeconds(meters: number, speed = 4) {
    return meters * 3.6 / speed; // 기본 시속 4km 기준
}

export function formatWalkingDistance(meters: number) {
    return meters < 1000 ? `${Math.round(meters)}m` : `${(meters / 1000).toFixed(2)}km`;
}

// 경로가 바뀔 때만 각 지점에서 보행로 끝까지의 거리를 더해 둬요.
export function prepareWalkingPath(path: WalkingMapPoint[]) {
    const remaining = new Array<number>(path.length).fill(0);
    for (let i = path.length - 2; i >= 0; i--) {
        remaining[i] = remaining[i + 1] + distanceBetweenPoints(path[i], path[i + 1]);
    }

    return { remaining, turns: findWalkingTurns(path, remaining) };
}

export function measureWalkingPath(path: WalkingMapPoint[]) {
    const { remaining, turns } = prepareWalkingPath(path);
    return function locate(here: WalkingMapPoint, previous: number | null) {
        let distanceFromRoute = Infinity;
        let remainingMeters = 0;
        let position = 0;
        let bestScore = Infinity;
        const scale = metersPerDegree * Math.cos(here.lat * Math.PI / 180);
        for (let i = 0; i < path.length; i++) {
            const a = path[i];
            const b = path[i + 1] ?? a;
            const x = (here.lon - a.lon) * scale;
            const y = (here.lat - a.lat) * metersPerDegree;
            const dx = (b.lon - a.lon) * scale;
            const dy = (b.lat - a.lat) * metersPerDegree;
            const lengthSquared = dx * dx + dy * dy;
            const fraction = lengthSquared ? Math.max(0, Math.min(1, (x * dx + y * dy) / lengthSquared)) : 0;
            const offset = Math.hypot(x - fraction * dx, y - fraction * dy);
            const endRemaining = remaining[i + 1] ?? 0;
            const meters = endRemaining + (1 - fraction) * (remaining[i] - endRemaining);
            // 겹치는 구간에서는 직전에 걷던 구간을 우선해 남은 거리가 튀지 않게 해요.
            const change = previous === null ? 0 : Math.abs(previous - meters);
            const score = offset + 5 * change / (change + 25);
            distanceFromRoute = Math.min(distanceFromRoute, offset);
            if (score < bestScore) {
                bestScore = score;
                remainingMeters = meters;
                position = i + fraction;
            }
        }
        // 모퉁이를 몇 걸음 지날 때까지는 같은 안내를 유지해요.
        const nextTurnIndex = turns.findIndex(turn => remainingMeters >= turn.remainingMeters - 4);
        return { distanceFromRoute, remainingMeters, position, path, turns, nextTurnIndex };
    };
}
