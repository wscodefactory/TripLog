import { turnTextKeys } from "./walkingTurns";
import { useLanguage } from "../../../i18n/useLanguage";
import { formatWalkingDistance } from "./walkingNavigation";
import type { WalkingTurn } from "./walkingTurns";

type Props = {
    title: string;
    turns: WalkingTurn[];
    remainingMeters: number;
};

export default function WalkingTurnList({ title, turns, remainingMeters }: Props) {
    const { t } = useLanguage();
    return (
        <details className="walking-directions">
            <summary>{title}</summary>
            {turns.length ? (
                <ol>
                    {turns.map(turn => (
                        <li key={turn.remainingMeters}>
                            {t("turnIn", {
                                distance: formatWalkingDistance(
                                    Math.max(0, remainingMeters - turn.remainingMeters)
                                ),
                                turn: t(turnTextKeys[turn.direction]),
                            })}
                        </li>
                    ))}
                </ol>
            ) : (
                <p>{t("noTurns")}</p>
            )}
        </details>
    );
}
