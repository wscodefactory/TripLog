import { turnTextKeys } from "./walkingTurns";
import { useLanguage } from "../../../i18n/useLanguage";
import { useEffect, type RefObject } from "react";
import { formatWalkingDistance, type WalkingProgress } from "./walkingNavigation";
import type { WalkingTurn } from "./walkingTurns";
import WalkingTurnList from "./WalkingTurnList";

const arrows = { 좌회전: "↰", 우회전: "↱", 유턴: "↶" };

function distanceToTurn(progress: WalkingProgress, turn: WalkingTurn) {
    return Math.max(0, progress.remainingMeters - turn.remainingMeters);
}

type Props = { progress: WalkingProgress; mapRef: RefObject<kakao.maps.Map | null> };

export default function WalkingDirections({ progress, mapRef }: Props) {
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
        const marker = new kakao.maps.CustomOverlay({
            map,
            position: new kakao.maps.LatLng(next.point.lat, next.point.lon),
            content: label, yAnchor: 1.25, zIndex: 4,
        });
        return () => marker.setMap(null);
    }, [mapRef, next, turnLabel]);

    if (onPlazaApproach) return <p>{t("seoulStationCrossing")}</p>;
    if (!next) {
        return <p>{t(remainingMeters > 5 ? "continueAhead" : "endOfPath")}</p>;
    }
    const meters = distanceToTurn(progress, next);
    return (
        <section aria-label={t("nextTurn")} className="walking-directions">
            <strong>
                <span aria-hidden="true">{arrows[next.direction]} </span>
                {t(meters <= 7 ? "atCorner" : "turnAhead", { distance: formatWalkingDistance(meters), turn: turnLabel })}
            </strong>
            {nextTurnIndex + 1 < turns.length && (
                <WalkingTurnList title={t("remainingTurns")} turns={turns.slice(nextTurnIndex)} remainingMeters={remainingMeters} />
            )}
        </section>
    );
}
