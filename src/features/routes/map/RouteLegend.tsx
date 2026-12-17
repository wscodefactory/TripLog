import { useLanguage } from "../../../i18n/useLanguage";
import { routeColors } from "./routeLines";

const labels = { walking: "walking", walked: "walkedPart", bus: "bus", subway: "subway", driving: "driving" } as const;

export default function RouteLegend({ modes, dashedWalk = false }: {
    modes: (keyof typeof labels)[];
    dashedWalk?: boolean;
}) {
    const { t } = useLanguage();
    return <div className="route-legend">
        {modes.map(mode => <span key={mode}>
            <i style={{ borderColor: routeColors[mode], borderTopStyle: dashedWalk && mode === "walking" ? "dashed" : "solid" }} />
            {t(mode === "walking" && modes.includes("walked") ? "remainingPart" : labels[mode])}
        </span>)}
    </div>;
}
