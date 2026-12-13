import { useLanguage } from "../../../i18n/useLanguage";
import type { TransitStep } from "./TransitRouteMap";

const stepLabels = {
    WALKING: "walking",
    BUS: "bus",
    SUBWAY: "subway",
} as const;

export default function TransitStepList({ steps }: { steps: TransitStep[] }) {
    const { language, t } = useLanguage();
    if (steps.length === 0) return null;

    return (
        <section>
            <h3>{t("steps")}</h3>
            <ol>
                {steps.map(({ properties }, index) => {
                    const nextStop = steps[index + 1]?.properties.stops?.[0]?.name;
                    const isFinalStep = index === steps.length - 1;
                    const walkingInstruction =
                        properties.type === "WALKING" &&
                        language !== "ko" &&
                        (nextStop
                            ? t("walkToStop", { name: nextStop })
                            : isFinalStep && t("walkToEnd"));
                    return (
                        <li key={index}>
                            <strong>{t(stepLabels[properties.type])}</strong>
                            {" · "}
                            {properties.distance.toLocaleString(language)}m{" · "}
                            {t("minutes", { n: Math.ceil(properties.time / 60) })}
                            {walkingInstruction && <div>{walkingInstruction}</div>}
                            {properties.vehicles?.length ? (
                                <div>
                                    {t("takeService", {
                                        services: properties.vehicles
                                            .map(vehicle => vehicle.name)
                                            .join(" / "),
                                    })}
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
