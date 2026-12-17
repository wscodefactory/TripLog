import { distanceMeters } from "../distanceMeters.js";

// 긴 대각선 이동에서는 두 지점을 감싼 직사각형의 면적이 거리의 제곱으로 늘어요.
// 보행축에 평행한 띠를 만들고, 출입구와 양 끝의 접근 보행로도 포함해요.
export function walkingArea(start, end, entrances, expanded) {
    const points = [start, end, ...entrances];
    const latitudes = points.map(point => point.latitude);
    const longitudes = points.map(point => point.longitude);
    const padding = expanded ? 0.014 : 0.003;
    const bounds = [
        Math.max(-90, Math.min(...latitudes) - padding),
        Math.max(-180, Math.min(...longitudes) - padding),
        Math.min(90, Math.max(...latitudes) + padding),
        Math.min(180, Math.max(...longitudes) + padding),
    ];
    const length = distanceMeters(
        { lat: start.latitude, lon: start.longitude },
        { lat: end.latitude, lon: end.longitude },
    );
    if (length < 3000 || Math.abs(start.longitude - end.longitude) > 180) {
        return { bounds, filter: bounds.join(","), long: false };
    }

    const north = 111195;
    const east = north * Math.cos((start.latitude + end.latitude) * Math.PI / 360);
    const dx = (end.longitude - start.longitude) * east;
    const dy = (end.latitude - start.latitude) * north;
    const norm = Math.hypot(dx, dy);
    const ux = dx / norm, uy = dy / norm;
    const offsets = points.map(point => {
        const x = (point.longitude - start.longitude) * east;
        const y = (point.latitude - start.latitude) * north;
        return { along: x * ux + y * uy, across: y * ux - x * uy };
    });
    const width = expanded ? Math.min(2400, Math.max(1400, length * 0.18)) : 600;
    const margin = expanded ? 1000 : 350;
    const left = Math.min(...offsets.map(p => p.along)) - margin;
    const right = Math.max(...offsets.map(p => p.along)) + margin;
    const low = Math.min(-width, ...offsets.map(p => p.across - margin));
    const high = Math.max(width, ...offsets.map(p => p.across + margin));
    const corners = [[left, low], [right, low], [right, high], [left, high]].map(([a, b]) => [
        start.latitude + (a * uy + b * ux) / north,
        start.longitude + (a * ux - b * uy) / east,
    ]);
    if (corners.some(([lat, lon]) => Math.abs(lat) > 90 || Math.abs(lon) > 180)) {
        return { bounds, filter: bounds.join(","), long: true };
    }
    const filter = 'poly:"' + corners.flat().map(v => v.toFixed(6)).join(" ") + '"';
    return { bounds, filter, long: true };
}
