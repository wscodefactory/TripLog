import { turnTextKeys, type WalkingTurn } from "./walkingTurns";
import { useLanguage } from "../../../i18n/useLanguage";
import { useEffect, type RefObject } from "react";
import { formatWalkingDistance, type WalkingProgress } from "./walkingNavigation";
import WalkingTurnList from "./WalkingTurnList";

const arrows = { 좌회전: "↰", 우회전: "↱", 유턴: "↶" };

function distanceToTurn(progress: WalkingProgress, turn: WalkingTurn) {
    return Math.max(0, progress.remainingMeters - turn.remainingMeters);
}

type Props = { livePositionRef: RefObject<kakao.maps.LatLng | null>; progress: WalkingProgress; mapRef: RefObject<kakao.maps.Map | null> };

export default function WalkingDirections({ progress, mapRef, livePositionRef }: Props) {
    const { t } = useLanguage();
    const { turns, nextTurnIndex, remainingMeters } = progress;
    const onPlazaApproach = progress.path[Math.floor(progress.position)]?.approximateNext;
    const next = onPlazaApproach ? undefined : turns[nextTurnIndex];
    const turnLabel = next ? t(turnTextKeys[next.direction]) : "";
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !next) return;
        const label = document.createElement("span");
        label.className = "walking-turn-marker";
        label.textContent = `${arrows[next.direction]} ${turnLabel}`;
        const position = new kakao.maps.LatLng(next.point.lat, next.point.lon);
        const marker = new kakao.maps.CustomOverlay({
            map,
            position,
            content: label,
            yAnchor: 0.5,
            xAnchor: 0.5,
            zIndex: 4,
        });
        // 다음 회전 안내를 경로 옆에 배치해 도착 핀과 현재 위치를 가리지 않게 해요.
        function alignTurn() {
            if (!map) return;
            const projection = map.getProjection();
            const { x, y } = projection.containerPointFromCoords(position);
            const right = projection.containerPointFromCoords(map.getBounds().getNorthEast()).x;
            const current = livePositionRef.current && projection.containerPointFromCoords(livePositionRef.current);
            const shift = label.offsetWidth / 2 + 18;
            const away = current && x > 2 * shift && x < right - 2 * shift ? x > current.x : x < right / 2;
            const dy = current && current.y < y && y < current.y + 55 ? 30 : -30;
            label.style.transform = "translate(" + (away ? shift : -shift) + "px," + dy + "px)";
        }
        alignTurn();
        kakao.maps.event.addListener(map, "idle", alignTurn);
        return () => {
            kakao.maps.event.removeListener(map, "idle", alignTurn);
            marker.setMap(null);
        };
    }, [mapRef, next, turnLabel, livePositionRef, progress.position]);

    if (onPlazaApproach) return <p>{t("seoulStationCrossing")}</p>;
    if (!next) {
        return <p>{t(remainingMeters > 5 ? "continueAhead" : "endOfPath")}</p>;
    }
    const meters = distanceToTurn(progress, next);
    return (
        <section aria-label={t("nextTurn")} className="walking-directions">
            <strong>
                <span aria-hidden="true">{arrows[next.direction]} </span>
                {t(meters <= 7 ? "atCorner" : "turnAhead", {
                    distance: formatWalkingDistance(meters),
                    turn: turnLabel,
                })}
            </strong>
            {nextTurnIndex + 1 < turns.length && (
                <WalkingTurnList
                    title={t("remainingTurns")}
                    turns={turns.slice(nextTurnIndex)}
                    remainingMeters={remainingMeters}
                />
            )}
        </section>
    );
}
