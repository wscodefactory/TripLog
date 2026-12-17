import type { useLanguage } from "../../i18n/useLanguage";

export function formatDuration(t: ReturnType<typeof useLanguage>["t"], minutes: number, estimate = false) {
    if (minutes < 60) return t(estimate ? "eta" : "minutes", { n: minutes });
    const hours = t("routeHours", { n: Math.floor(minutes / 60) });
    const time = minutes % 60 ? hours + " " + t("minutes", { n: minutes % 60 }) : hours;
    return estimate ? t("routeEstimate", { time }) : time;
}
