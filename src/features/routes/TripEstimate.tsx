import NearFood from "../explore/NearFood";
import type { RoutePoint } from "./RoutePointSearch";
import { getBusinessInfo } from "../restaurants/hours/getBusinessStatus";
import { useEffect, useState, type ReactNode } from "react";
import { useLanguage } from "../../i18n/useLanguage";
import { formatDuration } from "./formatDuration";
import { Icon } from "../../components/ui/Icons";
import { routeColors } from "./map/routeLines";
import type { TravelMode } from "./RouteResults";

export default function TripEstimate({ end, mode, seconds, meters, inProgress, children, color }: {
    end: RoutePoint;
    mode: TravelMode;
    color?: string;
    seconds: number;
    meters: number;
    inProgress?: boolean;
    children?: ReactNode;
}) {
    const { language, t } = useLanguage();
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        const update = () => setNow(Date.now());
        update();
        const timer = window.setInterval(update, 15000);
        return () => window.clearInterval(timer);
    }, []);
    const minutes = Math.ceil(seconds / 60);
    const arrival = new Date(now + minutes * 60000);
    const hours = end.businessHours;
    const info = hours === undefined ? null : getBusinessInfo(hours, arrival);
    const time = arrival.toLocaleTimeString(language, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Seoul" });
    const dayChange = Math.floor((arrival.getTime() + 9 * 3600000) / 86400000) - Math.floor((now + 9 * 3600000) / 86400000);
    const distance = meters < 1000 ? Math.round(meters) + " m" :
        (meters / 1000).toLocaleString(language, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " km";
    return <div className="trip-estimate" style={{ borderInlineStartColor: color ?? routeColors[mode] }}>
        <strong>
            <span><Icon name="clock" size={18} /> {formatDuration(t, minutes, true)}</span>
            <span>{inProgress ? t("remainingDistance", { distance }) : distance}</span>
        </strong>
        <span>{t(inProgress ? "arrivalLive" : "arrivalNow", { time: dayChange ? "+" + dayChange + "d " + time : time })}</span>
        {info && <span className="arrival-status" data-status={info.status}>
            {t("arrivalBusiness")} · {info.day?.temporary ? t("businessTemporaryClosure") : t(`business_${info.status}`)}
            {info.day && !info.day.closed && !info.overnightUntil && info.day.last_order &&
                (info.status === "open" || info.status === "orderClosed") &&
                ` · ${t("businessLastOrder")} ${info.day.last_order}`}
        </span>}
        {info && info.status !== "open" && <NearFood at={arrival}
            place={{latitude:end.latitude, longitude:end.longitude, address:null}} />}
        {children}
    </div>;
}
