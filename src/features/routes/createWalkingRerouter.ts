import type { RoutePoint } from "./RoutePointSearch";
import { distanceBetweenPoints, measureWalkingPath, fetchWalkingRoute, type WalkingMapPoint, type WalkingProgress, type WalkingResult } from "./walkingNavigation";

const offRouteMeters = 50;
const arrivalRadiusMeters = 25;
const maxAccuracyMeters = 35;
const confirmAfterMs = 5000;
const retryAfterMs = 30000;

export function createWalkingRerouter(
    initialPath: WalkingMapPoint[],
    destination: RoutePoint,
    onRoute: (result: WalkingResult) => void,
    onNotice: (text: string) => void,
    onArrival: () => void,
    onProgress: (progress: WalkingProgress | null) => void,
) {
    let locate = measureWalkingPath(initialPath);
    let previousProgress: WalkingProgress | null = null;
    let latestPosition: WalkingMapPoint | null = null;
    const destinationPoint = { lat: destination.latitude, lon: destination.longitude };
    let nearDestinationSince: number | null = null;
    let offRouteSince: number | null = null;
    let lastFixTime = -Infinity;
    let nextRequestAt = 0;
    let request: AbortController | null = null;
    let lastRerouteFrom: WalkingMapPoint | null = null;
    let stopped = false;

    function cancelRequest() {
        request?.abort();
        request = null;
    }

    function resetConfirmation() {
        nearDestinationSince = null;
        offRouteSince = null;
    }

    function stop() {
        stopped = true;
        cancelRequest();
    }

    async function update(fix: GeolocationPosition) {
        const { accuracy, latitude, longitude } = fix.coords;
        if (stopped || fix.timestamp <= lastFixTime || Date.now() - fix.timestamp > 30000) return;
        if (fix.timestamp - lastFixTime > 30000) resetConfirmation();
        lastFixTime = fix.timestamp;
        if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > maxAccuracyMeters) {
            resetConfirmation();
            return;
        }
        const here = { lat: latitude, lon: longitude };
        latestPosition = here;
        const nearDestination = distanceBetweenPoints(here, destinationPoint) <= arrivalRadiusMeters;
        if (nearDestination && accuracy <= arrivalRadiusMeters) {
            nearDestinationSince ??= fix.timestamp;
            if (fix.timestamp - nearDestinationSince >= confirmAfterMs) {
                stop();
                onArrival();
                return;
            }
        } else {
            nearDestinationSince = null;
        }
        const match = locate(here, previousProgress?.remainingMeters ?? null);
        const { distanceFromRoute, remainingMeters } = match;
        if (distanceFromRoute <= offRouteMeters + accuracy) {
            const tolerance = Math.max(3, accuracy / 2);
            if (!previousProgress || Math.abs(remainingMeters - previousProgress.remainingMeters) >= tolerance) {
                previousProgress = match;
            } else if (remainingMeters === 0 && previousProgress.remainingMeters !== 0) {
                previousProgress = match;
            }
            onProgress(previousProgress);
        } else {
            onProgress(null);
        }
        if (nearDestination || distanceFromRoute <= offRouteMeters + accuracy) {
            offRouteSince = null;
            lastRerouteFrom = null;
            if (request) {
                cancelRequest();
                onNotice("기존 경로로 안내를 계속해요.");
            }
            return;
        }

        offRouteSince ??= fix.timestamp;
        if (request || fix.timestamp - offRouteSince < confirmAfterMs || Date.now() < nextRequestAt) return;
        // 새 경로 입구와 GPS 위치가 떨어진 경우, 같은 자리에서 반복 조회하지 않아요.
        if (lastRerouteFrom && distanceBetweenPoints(here, lastRerouteFrom) < 30) return;

        const controller = new AbortController();
        request = controller;
        onNotice("경로를 벗어났어요. 현재 위치에서 다시 찾고 있어요.");
        try {
            const result = await fetchWalkingRoute({ latitude, longitude }, destination, controller.signal);
            if (controller.signal.aborted) return;
            if (!result.route?.points.length) {
                onNotice("새로 연결할 보행로를 찾지 못했어요. 기존 경로를 표시할게요.");
                return;
            }
            locate = measureWalkingPath(result.route.points);
            const progress = locate(latestPosition ?? here, null);
            previousProgress = progress.distanceFromRoute <= offRouteMeters + accuracy ? progress : null;
            onProgress(previousProgress);
            lastRerouteFrom = here;
            onRoute(result);
            onNotice("현재 위치에서 목적지까지 새 경로로 안내해요.");
        } catch {
            if (!controller.signal.aborted) onNotice("새 경로를 불러오지 못했어요. 기존 경로로 안내를 계속해요.");
        } finally {
            if (request === controller) {
                request = null;
                offRouteSince = null;
                nextRequestAt = Date.now() + retryAfterMs;
            }
        }
    }

    return { update, resetConfirmation, stop };
}
