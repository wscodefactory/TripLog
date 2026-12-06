import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import "./walking-guidance.css";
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
    const session = useRef<GuidanceSession | null>(null);
    const preview = useMemo(() => prepareWalkingPath(points), [points]);
    const [isGuiding, setIsGuiding] = useState(false);
    const [message, setMessage] = useState("");
    const [progress, setProgress] = useState<WalkingProgress | null>(null);

    const stop = useCallback((notice = "") => {
        const current = session.current;
        session.current = null;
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
            setMessage("지도가 열린 뒤 다시 눌러 주세요.");
            return;
        }
        if (!navigator.geolocation) {
            setMessage("이 브라우저에서는 내 위치를 확인할 수 없어요.");
            return;
        }

        const current: GuidanceSession = {
            watchId: null,
            marker: null,
            rerouter: createWalkingRerouter(points, destination, onGuidanceRoute, setMessage, () => {
                stop(`${destination.name}에 도착했어요. 길안내를 종료했어요.`);
            }, progress => {
                setProgress(progress);
                // 경로를 벗어나면 마지막으로 확인한 구간의 색을 유지해요.
                if (progress) onMapProgress(progress);
            }),
        };
        session.current = current;
        setIsGuiding(true);
        setMessage("현재 위치를 찾고 있어요.");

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
                    label.textContent = "내 위치";
                    current.marker = new kakao.maps.CustomOverlay({
                        map, position, content: label, xAnchor: 0.5, yAnchor: 1, zIndex: 5,
                    });
                    map.panTo(position);
                    setMessage("지도에 내 위치를 표시하고 있어요.");
                }
                void current.rerouter.update(fix);
            },
            error => {
                if (session.current !== current) return;
                if (error.code === error.PERMISSION_DENIED) {
                    stop("위치 권한이 꺼져 있어요. 브라우저에서 허용한 뒤 다시 시작해 주세요.");
                } else {
                    current.rerouter.resetConfirmation();
                    setMessage("위치 신호를 기다리고 있어요.");
                }
            },
            { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
        );
    }

    return (
        <div>
            <button type="button" onClick={isGuiding ? () => stop("길안내를 종료했어요.") : start}>
                {isGuiding ? "길안내 종료" : "길안내 시작"}
            </button>
            {!isGuiding && (
                <>
                    <p>길을 벗어나면 현재 위치에서 목적지까지 다시 찾아요.</p>
                    <WalkingTurnList title="출발 전 방향 미리보기" turns={preview.turns} remainingMeters={preview.remaining[0] ?? 0} />
                </>
            )}
            <p role="status">{message}</p>
            {isGuiding && progress && (
                <>
                    <WalkingDirections progress={progress} mapRef={mapRef} />
                    <p>남은 거리 {formatWalkingDistance(progress.remainingMeters)} · 예상 {Math.ceil(walkingSeconds(progress.remainingMeters) / 60)}분</p>
                </>
            )}
        </div>
    );
}
