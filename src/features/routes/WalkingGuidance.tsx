import type { RouteTextKey } from "../../i18n/routeTranslations";
import { useLanguage } from "../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import "./walking-guidance.css";
import { Icon } from "../explore/Icons";
import WalkingDirections from "./WalkingDirections";
import WalkingTurnList from "./WalkingTurnList";
import { createWalkingRerouter } from "./createWalkingRerouter";
import { formatWalkingDistance, prepareWalkingPath, walkingSeconds, type WalkingMapPoint, type WalkingProgress, type WalkingResult } from "./walkingNavigation";
import type { RoutePoint } from "./RoutePointSearch";

type GuidanceSession = {
    watchId: number | null;
    marker: kakao.maps.CustomOverlay | null;
    rerouter: ReturnType<typeof createWalkingRerouter>;
};

type GuidanceProps = {
    mapRef: RefObject<kakao.maps.Map | null>;
    points: WalkingMapPoint[];
    destination: RoutePoint;
    onGuidanceRoute: (result: WalkingResult | null) => void;
    onMapProgress: (progress: WalkingProgress | null) => void;
};

export default function WalkingGuidance({ mapRef, points, destination, onGuidanceRoute, onMapProgress }: GuidanceProps) {
    const { t } = useLanguage();
    const positionLabel = useRef<HTMLSpanElement | null>(null);
    const myPosition = t("myPosition");
    const session = useRef<GuidanceSession | null>(null);
    const preview = useMemo(() => prepareWalkingPath(points), [points]);
    const [isGuiding, setIsGuiding] = useState(false);
    const [message, setMessage] = useState<RouteTextKey | "">("");
    const [progress, setProgress] = useState<WalkingProgress | null>(null);

    const positionText = useRef(myPosition);
    useEffect(() => {
        positionText.current = myPosition;
        if (positionLabel.current) positionLabel.current.textContent = myPosition;
    }, [myPosition]);

    const stop = useCallback((notice: RouteTextKey | "" = "") => {
        const current = session.current;
        session.current = null;
        positionLabel.current = null;
        current?.rerouter.stop();
        onGuidanceRoute(null);
        if (current?.watchId != null) navigator.geolocation.clearWatch(current.watchId);
        current?.marker?.setMap(null);
        setIsGuiding(false);
        setProgress(null);
        onMapProgress(null);
        setMessage(notice);
    }, [onGuidanceRoute, onMapProgress]);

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
            rerouter: createWalkingRerouter(points, destination, onGuidanceRoute, setMessage, () => {
                stop("arrived");
            }, progress => {
                setProgress(progress);
                // 경로를 벗어나면 마지막으로 확인한 구간의 색을 유지해요.
                if (progress) onMapProgress(progress);
            }),
        };
        session.current = current;
        setIsGuiding(true);
        setMessage("findingLocation");

        current.watchId = navigator.geolocation.watchPosition(
            fix => {
                if (session.current !== current) return;
                const { coords } = fix;
                const position = new kakao.maps.LatLng(coords.latitude, coords.longitude);
                if (current.marker) {
                    current.marker.setPosition(position);
                    if (!map.getBounds().contain(position)) map.panTo(position);
                } else {
                    const label = document.createElement("span");
                    label.className = "walking-location";
                    positionLabel.current = label;
                    label.textContent = positionText.current;
                    current.marker = new kakao.maps.CustomOverlay({
                        map, position, content: label, xAnchor: 0.5, yAnchor: 1, zIndex: 5,
                    });
                    map.panTo(position);
                    setMessage("showingPosition");
                }
                void current.rerouter.update(fix);
            },
            error => {
                if (session.current !== current) return;
                if (error.code === error.PERMISSION_DENIED) {
                    stop("enableLocation");
                } else {
                    current.rerouter.resetConfirmation();
                    setMessage("waitingForSignal");
                }
            },
            { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
        );
    }

    return (
        <div>
            <button type="button" className={isGuiding ? "walking-action is-guiding" : "walking-action"}
                onClick={isGuiding ? () => stop("guidanceEnded") : start}>
                <Icon name={isGuiding ? "close" : "walk"} size={18} />
                {t(isGuiding ? "endGuidance" : "startGuidance")}
            </button>
            {!isGuiding && (
                <>
                    <p className="walking-note">{t("rerouteHint")}</p>
                    <WalkingTurnList title={t("previewTurns")} turns={preview.turns} remainingMeters={preview.remaining[0] ?? 0} />
                </>
            )}
            <p role="status">{message && t(message, { name: destination.isCurrentLocation ? t("currentLocation") : destination.name })}</p>
            {isGuiding && progress && (
                <>
                    <WalkingDirections progress={progress} mapRef={mapRef} />
                    <p>{t("remainingDistance", { distance: formatWalkingDistance(progress.remainingMeters) })} · {t("eta", { n: Math.ceil(walkingSeconds(progress.remainingMeters) / 60) })}</p>
                </>
            )}
        </div>
    );
}
