import { useLanguage } from "../../i18n/useLanguage";
import { filterOptionLabel } from "../../i18n/filterOptionLabels";
import { regionOptions, shortRegionName } from "../../../shared/regions.js";
import { trackDistance } from "../routes/walking/walkingGps";
import type { WalkTrackPoint } from "../routes/walking/WalkingJournalContext";
import type { VisitStop } from "./JournalRouteMap";

type RecordData = {date: string; gps_track?: WalkTrackPoint[]; walk_points?: VisitStop[]};

export default function Stats({ entries }: { entries: RecordData[] }) {
    const { t, language } = useLanguage();
    const months = new Map<string, number>();
    const regions = new Map<string, number>();
    let meters = 0;
    for (const entry of entries) {
        meters += trackDistance(entry.gps_track ?? []);
        const month = entry.date.slice(0, 7);
        months.set(month, (months.get(month) ?? 0) + 1);
        for (const stop of entry.walk_points ?? []) {
            const region = shortRegionName(stop.address?.trim().split(/\s+/)[0] ?? "");
            if (regionOptions.includes(region)) regions.set(region, (regions.get(region) ?? 0) + 1);
        }
    }
    function bars(values: [string, number][]) {
        const max = Math.max(1, ...values.map(([, n]) => n));
        return values.map(([key, n]) => <div className="trip-row" key={key}>
            <span>{filterOptionLabel(key, language)}</span>
            <progress style={{flex: 1, minWidth: 0}} value={n} max={max} />
            <b>{n}</b>
        </div>);
    }
    return <details className="trip-tool">
        <summary>{t("travelStats")} · GPS {(meters / 1000).toLocaleString(language, {maximumFractionDigits: 2})} km</summary>
        <h3>{t("monthCount")}</h3>
        {bars([...months].sort(([a],[b]) => b.localeCompare(a)))}
        <h3>{t("regionVisits")}</h3>
        {bars([...regions].sort((a,b) => b[1] - a[1]))}
        <small>{t("statsHint")}</small>
    </details>;
}
