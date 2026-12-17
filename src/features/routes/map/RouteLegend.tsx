import { useLanguage } from "../../../i18n/useLanguage";
import { routeColors } from "./routeLines";

const labels = { walking: "walking", walked: "walkedPart", driving: "driving" } as const;

export function LegendItem({ label, color, dashed }: { label: string; color: string; dashed?: boolean }) {
    return <span>
        <i style={{ borderColor: color, borderTopStyle: dashed ? "dashed" : "solid" }} />
        {label}
    </span>;
}

export default function RouteLegend({ modes }: {
    modes: (keyof typeof labels)[];
}) {
    const { t } = useLanguage();
    return <div className="route-legend">
        {modes.map(mode => <LegendItem key={mode} color={routeColors[mode]}
            label={t(mode === "walking" && modes.includes("walked") ? "remainingPart" : labels[mode])} />)}
    </div>;
}
