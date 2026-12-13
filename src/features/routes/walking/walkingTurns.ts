import type { WalkingMapPoint } from "./walkingNavigation";

export type WalkingTurn = {
    direction: "좌회전" | "우회전" | "유턴";
    point: WalkingMapPoint;
    remainingMeters: number;
    angle: number;
};

// 모퉁이 양쪽의 보행 방향을 비교해 짧은 선분 하나의 흔들림을 줄여요.
export function findWalkingTurns(path: WalkingMapPoint[], remaining: number[]) {
    const turns: WalkingTurn[] = [];
    const lookAroundMeters = 10;
    let before = 0;
    let after = 0;

    function pointAlong(segment: number, target: number) {
        const a = path[segment];
        const b = path[segment + 1];
        const length = remaining[segment] - remaining[segment + 1];
        const ratio = length > 0 ? (remaining[segment] - target) / length : 0;
        return { lat: a.lat + (b.lat - a.lat) * ratio, lon: a.lon + (b.lon - a.lon) * ratio };
    }

    for (let i = 1; i < path.length - 1; i++) {
        if (path[i - 1].approximateNext || path[i].approximateNext) continue;
        const meters = remaining[i];
        const approach = Math.min(remaining[0], meters + lookAroundMeters);
        const exit = Math.max(0, meters - lookAroundMeters);
        if (approach - meters < 2 || meters - exit < 2) continue;
        while (before < i - 1 && remaining[before + 1] >= approach) before++;
        after = Math.max(after, i);
        while (after < path.length - 2 && remaining[after + 1] > exit) after++;
        const from = pointAlong(before, approach);
        const to = pointAlong(after, exit);
        const point = path[i];
        const scale = Math.cos(point.lat * Math.PI / 180);
        const bearingIn = Math.atan2((point.lon - from.lon) * scale, point.lat - from.lat);
        const bearingOut = Math.atan2((to.lon - point.lon) * scale, to.lat - point.lat);
        const angle = ((bearingOut - bearingIn) * 180 / Math.PI + 540) % 360 - 180;
        const magnitude = Math.abs(angle);
        if (magnitude < 40) continue;
        const direction = magnitude >= 155 ? "유턴" : angle > 0 ? "우회전" : "좌회전";
        const turn: WalkingTurn = { direction, point, remainingMeters: meters, angle: magnitude };
        const last = turns.at(-1);
        // 하나의 둥근 모퉁이가 같은 방향 안내 여러 개로 나뉘지 않게 해요.
        if (last?.direction === direction && last.remainingMeters - meters < 12) {
            if (magnitude > last.angle) turns[turns.length - 1] = turn;
        } else {
            turns.push(turn);
        }
    }
    return turns;
}
export const turnTextKeys = { 좌회전: "turnLeft", 우회전: "turnRight", 유턴: "uTurn" } as const;

