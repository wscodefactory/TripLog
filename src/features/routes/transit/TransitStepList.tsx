import { useLanguage } from "../../../i18n/useLanguage";
import { transitColor } from "./transitColors";
import type { TransitStep } from "./TransitRouteMap";

const stepLabels = {
    WALKING: "walking",
    BUS: "bus",
    SUBWAY: "subway",
} as const;

export default function TransitStepList({ steps, focus, onFocus }: { steps: TransitStep[]; focus: number | null; onFocus: (index: number | null) => void }) {
    const { language, t } = useLanguage();
    if (steps.length === 0) return null;

    return (
        <section className="transit-timeline">
            <h3>{t("steps")}</h3>
            <ol>
                {steps.map((step, index) => {
                    const { properties } = step;
                    const nextStop = steps[index + 1]?.properties.stops?.[0]?.name;
                    const isFinalStep = index === steps.length - 1;
                    const walkingInstruction =
                        properties.type === "WALKING" &&
                        language !== "ko" &&
                        (nextStop
                            ? t("walkToStop", { name: nextStop })
                            : isFinalStep && t("walkToEnd"));
                    return (
                        <li key={index} style={{ borderColor: transitColor(step) }}>
                            {(steps[index].path?.points?.length ?? 0) >= 2 && (
                                <button type="button" aria-pressed={focus === index}
                                    onClick={() => onFocus(focus === index ? null : index)}>
                                    {t(focus === index ? "fullRoute" : "showLeg")}
                                </button>
                            )}
                            <strong>{t(stepLabels[properties.type])}</strong>
                            {" · "}
                            {properties.distance.toLocaleString(language)}m{" · "}
                            {t("minutes", { n: Math.ceil(properties.time / 60) })}
                            {walkingInstruction && <div>{walkingInstruction}</div>}
                            {properties.vehicles?.length ? (
                                <div className="transit-services">
                                    {t("takeService")}
                                    {properties.vehicles.map((vehicle, i) => (
                                        <span key={i}>
                                            <i style={{ backgroundColor: transitColor(step, vehicle) }} />
                                            {vehicle.name}
                                        </span>
                                    ))}
                                </div>
                            ) : null}
                            {properties.guidance &&
                                (language === "ko" || !/[가-힣]/u.test(properties.guidance) ? (
                                    <div>{properties.guidance}</div>
                                ) : (
                                    <details
                                        open={
                                            !(
                                                walkingInstruction ||
                                                properties.vehicles?.length ||
                                                properties.stops?.length
                                            )
                                        }
                                    >
                                        <summary>{t("providerGuidance")}</summary>
                                        <div lang="ko">{properties.guidance}</div>
                                    </details>
                                ))}
                            {properties.type !== "WALKING" &&
                                properties.stops &&
                                properties.stops.length >= 2 && (
                                    <div>
                                        {t("boardAt", { name: properties.stops[0].name })}
                                        {" → "}
                                        {t("getOffAt", {
                                            name: properties.stops[properties.stops.length - 1]
                                                .name,
                                        })}
                                    </div>
                                )}
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}
