import { formatWalkingDistance } from "./walkingNavigation";
import type { WalkingTurn } from "./walkingTurns";

type Props = {
    title: string;
    turns: WalkingTurn[];
    remainingMeters: number;
};

export default function WalkingTurnList({ title, turns, remainingMeters }: Props) {
    return (
        <details className="walking-directions">
            <summary>{title}</summary>
            {turns.length ? (
                <ol>
                    {turns.map(turn => (
                        <li key={turn.remainingMeters}>
                            {formatWalkingDistance(Math.max(0, remainingMeters - turn.remainingMeters))} 앞 · {turn.direction}
                        </li>
                    ))}
                </ol>
            ) : <p>큰 회전 없이 경로를 따라 걸어가는 구간이에요.</p>}
        </details>
    );
}
