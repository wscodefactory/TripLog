import { useEffect, useState } from "react";
import { useLanguage } from "../../i18n/useLanguage";
import type { Place } from "./catalog";
import { useLocations } from "./useLocations";

type Forecast = { current: {time: string; temperature_2m: number; precipitation: number};
    hourly: {time: string[]; precipitation_probability: (number|null)[]} };

export default function Weather({place}: {place: Place}) {
    const { t } = useLanguage();
    const [open, setOpen] = useState(false);
    const location = useLocations([place], open);
    const { latitude, longitude } = location.locate(place);
    const [forecast, setForecast] = useState<Forecast | null>(null);
    const [error, setError] = useState(false);
    useEffect(() => {
        if (!open || latitude == null || longitude == null) return;
        const controller = new AbortController();
        const params = new URLSearchParams({latitude: latitude.toFixed(2), longitude: longitude.toFixed(2),
            current: "temperature_2m,precipitation", hourly: "precipitation_probability",
            forecast_hours: "3", timezone: "Asia/Seoul"});
        async function update() {
            try {
                const response = await fetch("https://api.open-meteo.com/v1/forecast?" + params,
                    {signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)])});
                if (!response.ok) throw new Error();
                const data = await response.json();
                if (!Number.isFinite(data.current?.temperature_2m) || !Array.isArray(data.hourly?.time)) throw new Error();
                if (!controller.signal.aborted) { setForecast(data); setError(false); }
            } catch { if (!controller.signal.aborted) setError(true); }
        }
        setError(false);
        void update();
        const interval = window.setInterval(update, 900000);
        return () => { controller.abort(); clearInterval(interval); };
    }, [open, latitude, longitude]);
    return <details className="trip-tool" onToggle={e => setOpen(e.currentTarget.open)}>
        <summary>{t("placeWeather")}</summary>
        {error || location.failed || (!place.address && latitude == null) ? <p role="status">{t("weatherError")}</p> :
            forecast ? <>
                <p><strong>{forecast.current.temperature_2m} °C</strong> · {forecast.current.precipitation} mm · {forecast.current.time.slice(-5)} KST</p>
                <small>{t("rainChance")}</small>
                <div className="trip-row">{forecast.hourly.time.map((time,i) => <strong key={time}>
                    {time.slice(-5)} · {forecast.hourly.precipitation_probability[i] ?? "–"}%
                </strong>)}</div>
            </> : <p role="status">{t("pageLoading")}</p>}
        <small><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather data by Open-Meteo</a> · CC BY 4.0</small>
    </details>;
}
