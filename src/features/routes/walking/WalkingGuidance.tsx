import type { RouteTextKey } from "../../../i18n/routeTranslations";
import { useLanguage } from "../../../i18n/useLanguage";
import { useCallback, useEffect, useContext, useMemo, useRef, useState, type RefObject } from "react";
import "../../../style/routes/walking-guidance.css";
import { Icon } from "../../../components/ui/Icons";
import WalkingDirections from "./WalkingDirections";
import WalkingTurnList from "./WalkingTurnList";
import { createWalkingRerouter } from "./createWalkingRerouter";
import {
    formatWalkingDistance,
    prepareWalkingPath,
    type WalkingAccess,
    type GuidanceState,
    type WalkingMapPoint,
    type WalkingProgress,
    type WalkingResult,
} from "./walkingNavigation";
import type { RoutePoint } from "../RoutePointSearch";
import { appendPosition, createFixFilter, maxFixAge, reliableFix } from "./walkingGps";
import { WalkingJournalContext, type WalkTrackPoint } from "./WalkingJournalContext";

type GuidanceSession = {
    watchId: number | null;
    marker: kakao.maps.CustomOverlay | null;
    rerouter: ReturnType<typeof createWalkingRerouter>;

    track: WalkTrackPoint[];
    expiry?: number;
    transientError?: number;
};

type GuidanceProps = {
    mapRef: RefObject<kakao.maps.Map | null>;
    livePositionRef: RefObject<kakao.maps.LatLng | null>;
    points: WalkingMapPoint[];
    access?: WalkingAccess | null;
    destination: RoutePoint;
    onGuidanceRoute: (result: WalkingResult | null) => void;
    onState: (value: GuidanceState) => void;
    onMapProgress: (progress: WalkingProgress | null) => void;
};

export default function WalkingGuidance({
    mapRef,
    livePositionRef,
    points,
    access,
    destination,
    onGuidanceRoute,
    onMapProgress,
    onState,
}: GuidanceProps) {
    const { t } = useLanguage();
    const openWalkingJournal = useContext(WalkingJournalContext);
    const positionLabel = useRef<HTMLSpanElement | null>(null);
    const myPosition = t("myPosition");
    const session = useRef<GuidanceSession | null>(null);
    const preview = useMemo(() => prepareWalkingPath(points), [points]);
    const [isGuiding, setIsGuiding] = useState(false);
    const [message, setMessage] = useState<RouteTextKey | "">("");
    const [progress, setProgress] = useState<WalkingProgress | null>(null);

    const [walked, setWalked] = useState(0);
    const [accuracy, setAccuracy] = useState<number | null>(null);
    const positionText = useRef(myPosition);
    useEffect(() => {
        positionText.current = myPosition;
        if (positionLabel.current) positionLabel.current.textContent = myPosition;
    }, [myPosition]);

    const stop = useCallback(
        (notice: RouteTextKey | "" = "") => {
            const current = session.current;

            const finishedWalk = notice === "guidanceEnded" || notice === "arrived";

            if (finishedWalk && current) {
                openWalkingJournal?.([...current.track]);
            }

            session.current = null;
            positionLabel.current = null;
            current?.rerouter.stop();
            window.clearTimeout(current?.expiry);
            window.clearTimeout(current?.transientError);
            livePositionRef.current = null;
            setAccuracy(null);
            setWalked(0);
            onGuidanceRoute(null);
            if (current?.watchId != null) navigator.geolocation.clearWatch(current.watchId);
            current?.marker?.setMap(null);
            setIsGuiding(false);
            setProgress(null);
            onState("idle");
            onMapProgress(null);
            setMessage(notice);
        },
        [onGuidanceRoute, onMapProgress, openWalkingJournal, onState, livePositionRef],
    );

    // 경로를 바꾸거나 도보 화면을 닫으면 이전 위치 요청도 정리해요.
    useEffect(() => () => stop(), [stop]);

    function start() {
        if (session.current) return;
        const map = mapRef.current;
        if (!map) {
            setMessage("waitForMap");
            return;
        }
        if (!navigator.geolocation) {
            setMessage("cannotLocate");
            return;
        }

        const current: GuidanceSession = {
            watchId: null,
            marker: null,
            track: [],
            rerouter: createWalkingRerouter(
                points,
                destination,
                onGuidanceRoute,
                setMessage,
                () => {
                    stop("arrived");
                },
                progress => {
                    setProgress(progress);
                    onState(progress ? "tracking" : "offPath");
                    if (progress) onMapProgress(progress);
                },
                access,
            ),
        };
        session.current = current;
        onState("waiting");
        setIsGuiding(true);
        setMessage("findingLocation");

        let lastTimestamp = -Infinity;
        const acceptMovement = createFixFilter();
        function waitForSignal() {
            if (session.current !== current) return;
            current.rerouter.signalLost();
            current.marker?.setMap(null);
            current.marker = null;
            livePositionRef.current = null;
            positionLabel.current = null;
            setAccuracy(null);
            onState("waiting");
            setMessage("");
        }

        current.watchId = navigator.geolocation.watchPosition(
            fix => {
                if (session.current !== current) return;
                const { latitude, longitude, accuracy } = fix.coords;
                const { timestamp } = fix;

                if (timestamp <= lastTimestamp) return;
                window.clearTimeout(current.transientError);
                if (!reliableFix(fix)) {
                    waitForSignal();
                    return;
                }
                if (!acceptMovement(fix)) return;
                lastTimestamp = timestamp;
                window.clearTimeout(current.expiry);
                current.expiry = window.setTimeout(waitForSignal, maxFixAge - (Date.now() - timestamp));
                setAccuracy(Math.ceil(accuracy));
                const delta = appendPosition(current.track, fix);
                if (delta) setWalked(value => value + delta);

                const position = new kakao.maps.LatLng(latitude, longitude);
                livePositionRef.current = position;
                if (current.marker) {
                    current.marker.setPosition(position);
                    if (!map.getBounds().contain(position)) map.panTo(position);
                } else {
                    const label = document.createElement("span");
                    label.className = "walking-location";
                    positionLabel.current = label;
                    label.textContent = positionText.current;
                    current.marker = new kakao.maps.CustomOverlay({
                        map,
                        position,
                        content: label,
                        xAnchor: 0.5,
                        yAnchor: 0.5,
                        zIndex: 5,
                    });
                    map.setLevel(Math.min(3, map.getLevel()));
                    map.setCenter(position);
                    setMessage("showingPosition");
                }
                void current.rerouter.update(fix);
            },
            error => {
                if (session.current !== current) return;
                if (error.code === error.PERMISSION_DENIED) {
                    stop("enableLocation");
                } else if (error.code === error.POSITION_UNAVAILABLE) {
                    // 정밀 위치로 전환할 때 잠시 발생하는 오류로 안내를 초기화하지 않아요.
                    window.clearTimeout(current.transientError);
                    current.transientError = window.setTimeout(waitForSignal, 1200);
                } else {
                    waitForSignal();
                }
            },
            { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
        );
    }

    return (
        <div className={isGuiding ? "walk-live" : undefined}>
            <button
                type="button"
                className={isGuiding ? "walking-action is-guiding" : "walking-action"}
                onClick={isGuiding ? () => stop("guidanceEnded") : start}
            >
                <Icon name={isGuiding ? "close" : "walk"} size={18} />
                {t(isGuiding ? "endGuidance" : "startGuidance")}
            </button>
            {isGuiding && accuracy != null && (
                <button type="button" className="route-more" onClick={() => {
                    const marker = session.current?.marker;
                    const map = mapRef.current;
                    if (!marker || !map) return;
                    map.setLevel(3);
                    map.setCenter(marker.getPosition() as kakao.maps.LatLng);
                }}>
                    <Icon name="compass" size={15} /> {t("locateAgain")}
                </button>
            )}
            {!isGuiding && (
                <>
                    <p className="walking-note">{t("rerouteHint")}</p>
                    <WalkingTurnList
                        title={t("previewTurns")}
                        turns={preview.turns}
                        remainingMeters={preview.remaining[0] ?? 0}
                    />
                </>
            )}
            <p role="status">
                {message &&
                    t(message, {
                        name: destination.isCurrentLocation ? t("currentLocation") : destination.name,
                    })}
            </p>
            {isGuiding && (
                <div className="walk-stats">
                    <b>{t("trackedWalk", { distance: formatWalkingDistance(walked) })}</b>
                    {accuracy != null && <span>{t("gpsAccuracy", { n: accuracy })}</span>}
                </div>
            )}
            {isGuiding && progress && (
                <WalkingDirections livePositionRef={livePositionRef} progress={progress} mapRef={mapRef} />
            )}
        </div>
    );
}
