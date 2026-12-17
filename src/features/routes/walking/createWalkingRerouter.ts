import { reliableFix, maxFixAge } from "./walkingGps";
import type { RouteTextKey } from "../../../i18n/routeTranslations";
import type { RoutePoint } from "../RoutePointSearch";
import {
    distanceBetweenPoints,
    measureWalkingPath,
    fetchWalkingRoute,
    type WalkingAccess,
    type WalkingMapPoint,
    type WalkingProgress,
    type WalkingResult,
} from "./walkingNavigation";

const offRouteMeters = 50;
const arrivalRadiusMeters = 25;

const confirmAfterMs = 5000;
const retryAfterMs = 30000;

export function createWalkingRerouter(
    initialPath: WalkingMapPoint[],
    destination: RoutePoint,
    onRoute: (result: WalkingResult) => void,
    onNotice: (text: RouteTextKey) => void,
    onArrival: () => void,
    onProgress: (progress: WalkingProgress | null) => void,
    initialAccess?: WalkingAccess | null,
) {
    let locate = measureWalkingPath(initialPath);
    let access = initialAccess;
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
        if (stopped || fix.timestamp <= lastFixTime) return;
        if (!reliableFix(fix)) {
            resetConfirmation();
            return;
        }
        if (fix.timestamp - lastFixTime > maxFixAge) resetConfirmation();
        lastFixTime = fix.timestamp;
        const here = { lat: latitude, lon: longitude };
        latestPosition = here;
        const destinationMeters = distanceBetweenPoints(here, destinationPoint);
        const nearDestination = destinationMeters <= arrivalRadiusMeters;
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
        // 출발지와 실제 보행로 사이의 접근 구간에서 불필요한 재탐색을 막아요.
        const approachingStart = match.position === 0 &&
            distanceFromRoute <= (access?.startMeters ?? 0) + accuracy;
        const approachingEnd = match.position === match.path.length - 1 &&
            destinationMeters <= (access?.endMeters ?? 0) + accuracy &&
            distanceFromRoute <= (access?.endMeters ?? 0) + accuracy;
        const isOnRoute = distanceFromRoute <= offRouteMeters + accuracy || approachingStart || approachingEnd;
        if (isOnRoute) {
            const tolerance = Math.max(3, accuracy / 2);
            if (
                !previousProgress ||
                Math.abs(remainingMeters - previousProgress.remainingMeters) >= tolerance ||
                (remainingMeters === 0 && previousProgress.remainingMeters !== 0)
            ) {
                previousProgress = match;
            }
            onProgress({ ...previousProgress, destinationMeters, distanceFromRoute });
        } else {
            onProgress(null);
        }
        if (nearDestination || isOnRoute) {
            offRouteSince = null;
            lastRerouteFrom = null;
            if (request) {
                cancelRequest();
                onNotice("continueRoute");
            }
            return;
        }

        offRouteSince ??= fix.timestamp;
        if (request || fix.timestamp - offRouteSince < confirmAfterMs || Date.now() < nextRequestAt)
            return;
        // 새 경로 입구와 GPS 위치가 떨어진 경우, 같은 자리에서 반복 조회하지 않아요.
        if (lastRerouteFrom && distanceBetweenPoints(here, lastRerouteFrom) < 30) return;

        const controller = new AbortController();
        request = controller;
        onNotice("recalculating");
        try {
            const result = await fetchWalkingRoute(
                { latitude, longitude },
                destination,
                controller.signal,
            );
            if (controller.signal.aborted) return;
            if (!result.route?.points.length) {
                onNotice("noNewWalkway");
                return;
            }
            access = result.nearbyAccess;
            locate = measureWalkingPath(result.route.points);
            const progress = locate(latestPosition ?? here, null);
            previousProgress = progress.distanceFromRoute <= offRouteMeters + accuracy ? progress : null;
            onProgress(previousProgress);
            lastRerouteFrom = here;
            onRoute(result);
            onNotice("newRouteReady");
        } catch {
            if (!controller.signal.aborted) onNotice("rerouteFailed");
        } finally {
            if (request === controller) {
                request = null;
                offRouteSince = null;
                nextRequestAt = Date.now() + retryAfterMs;
            }
        }
    }

    function signalLost() {
        resetConfirmation();
        cancelRequest();
        onProgress(null);
    }
    return { update, signalLost, stop };
}
