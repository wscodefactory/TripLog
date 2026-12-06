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
    const { turns, nextTurnIndex, remainingMeters } = progress;
    const next = turns[nextTurnIndex];
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !next) return;
        const label = document.createElement("span");
        label.className = "walking-turn-marker";
        label.textContent = `${arrows[next.direction]} ${next.direction}`;
        const marker = new kakao.maps.CustomOverlay({
            map,
            position: new kakao.maps.LatLng(next.point.lat, next.point.lon),
            content: label, yAnchor: 1.25, zIndex: 4,
        });
        return () => marker.setMap(null);
    }, [mapRef, next]);

    if (!next) {
        return <p>{remainingMeters > 5 ? "경로를 따라 목적지 방향으로 계속 걸어가세요." : "안내 경로의 끝이에요. 목적지 위치를 확인해 주세요."}</p>;
    }
    const meters = distanceToTurn(progress, next);
    return (
        <section aria-label="다음 방향" className="walking-directions">
            <strong>
                <span aria-hidden="true">{arrows[next.direction]} </span>
                {meters <= 7 ? "이 모퉁이에서" : `약 ${formatWalkingDistance(meters)} 앞에서`} {next.direction}
            </strong>
            {nextTurnIndex + 1 < turns.length && (
                <WalkingTurnList title="남은 방향 안내" turns={turns.slice(nextTurnIndex)} remainingMeters={remainingMeters} />
            )}
        </section>
    );
}
