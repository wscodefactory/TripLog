import type { WalkTrackPoint } from "./WalkingJournalContext";

export const maxFixAge = 15000;
export const maxAccuracy = 35;

export function reliableFix(fix: GeolocationPosition, now = Date.now()) {
    const { latitude, longitude, accuracy } = fix.coords;
    const age = now - fix.timestamp;
    return Number.isFinite(latitude) && Number.isFinite(longitude) && age >= 0 && age <= maxFixAge &&
        Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 &&
        Number.isFinite(accuracy) && accuracy >= 0 && accuracy <= maxAccuracy;
}

// 출발지 검색은 첫 저정밀 위치로 확정하지 않고, 정밀한 위치를 받으면 즉시 관측을 종료해요.
export function locateStart(
    selected: (fix: GeolocationPosition) => void,
    failed: (reason: "locationPermission" | "locationFailed" | "lowAccuracy") => void,
) {
    let active = true;
    let received = false;
    let watch: number | undefined;
    const timeout = window.setTimeout(() => fail(received ? "lowAccuracy" : "locationFailed"), 15000);
    function cancel() {
        active = false;
        window.clearTimeout(timeout);
        if (watch !== undefined) navigator.geolocation.clearWatch(watch);
    }
    function fail(reason: Parameters<typeof failed>[0]) {
        if (!active) return;
        cancel();
        failed(reason);
    }
    watch = navigator.geolocation.watchPosition(fix => {
        if (!active) return;
        received = true;
        if (!reliableFix(fix)) return;
        cancel();
        selected(fix);
    }, error => {
        if (error.code === error.PERMISSION_DENIED) fail("locationPermission");
        else if (error.code === error.TIMEOUT) fail(received ? "lowAccuracy" : "locationFailed");
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
    return cancel;
}

// 일시적으로 먼 곳으로 튄 위치는 다음 관측에서도 같은 위치가 나올 때까지 보류해요.
export function createFixFilter() {
    let previous: WalkTrackPoint | undefined;
    let candidate: WalkTrackPoint | undefined;
    return (fix: GeolocationPosition) => {
        const point = { lat: fix.coords.latitude, lng: fix.coords.longitude, timestamp: fix.timestamp };
        if (previous && point.timestamp - previous.timestamp <= maxFixAge &&
            !continuousStep(previous, point) && (!candidate || !continuousStep(candidate, point))) {
            candidate = point;
            return false;
        }
        previous = point;
        candidate = undefined;
        return true;
    };
}

function metersBetween(a: WalkTrackPoint, b: WalkTrackPoint) {
    const rad = Math.PI / 180;
    const x = (b.lng - a.lng) * Math.cos((a.lat + b.lat) * rad / 2);
    return Math.hypot(x, b.lat - a.lat) * rad * 6371000;
}

export function continuousStep(a: WalkTrackPoint, b: WalkTrackPoint) {
    const seconds = (b.timestamp - a.timestamp) / 1000;
    return seconds > 0 && seconds <= 60 && metersBetween(a, b) <= 3.5 * seconds + 10;
}

export function trackDistance(track: WalkTrackPoint[]) {
    let meters = 0;
    for (let i = 1; i < track.length; i++) {
        if (continuousStep(track[i - 1], track[i])) meters += metersBetween(track[i - 1], track[i]);
    }
    return meters;
}

export function appendPosition(track: WalkTrackPoint[], fix: GeolocationPosition) {
    const { latitude: lat, longitude: lng, accuracy } = fix.coords;
    const point = { lat, lng, timestamp: Math.round(fix.timestamp) };
    const last = track.at(-1);
    if (last) {
        const elapsed = point.timestamp - last.timestamp;
        if (elapsed <= 0) return 0;
        const step = metersBetween(last, point);
        // 정지 중 흔들림은 누적하지 않고 긴 수신 공백은 새 구간으로 시작해요.
        if (elapsed <= 60000) {
            if (step < Math.max(4, accuracy * 0.6) || !continuousStep(last, point)) return 0;
            track.push(point);
            return step;
        }
    }
    track.push(point);
    return 0;
}
