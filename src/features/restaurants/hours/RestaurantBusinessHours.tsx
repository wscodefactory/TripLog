import { useEffect, useState } from "react";
import { useLanguage } from "../../../i18n/useLanguage";
import { getBusinessInfo } from "./getBusinessStatus";
import {
    is24HourDay,
    weekdays,
    type BusinessHours,
    type ClosureRule,
    type DayHours,
} from "../Restaurant";

export default function RestaurantBusinessHours({ hours }: { hours: BusinessHours | null }) {
    const { t } = useLanguage();
    const [now, setNow] = useState(() => new Date());
    const hasSchedule =
        !!hours?.closed_dates?.length || !!hours?.closures?.length ||
        weekdays.some(({ key }) => hours?.[key] !== undefined);

    useEffect(() => {
        if (!hasSchedule) return;
        let timer: number;

        function refresh() {
            window.clearTimeout(timer);
            if (document.visibilityState === "hidden") return;
            const time = new Date();
            setNow(time);
            timer = window.setTimeout(refresh, 60_000 - (time.getTime() % 60_000));
        }

        refresh();
        document.addEventListener("visibilitychange", refresh);
        return () => {
            window.clearTimeout(timer);
            document.removeEventListener("visibilitychange", refresh);
        };
    }, [hasSchedule]);

    const { today, dateKey, day: todayHours, status, overnightUntil } = getBusinessInfo(hours, now);
    const upcoming = hours?.closed_dates?.filter(date => date >= dateKey).sort();

    function formatRule(rule: ClosureRule) {
        const day = t(`businessDay_${rule.weekday}`);
        switch (rule.type) {
            case "monthly": {
                const weeks = rule.weeks
                    .map(n => (n === -1 ? t("businessLastWeek") : t("businessWeekNumber", { n })))
                    .join(", ");
                return t("businessMonthlyOff", { day, weeks });
            }
            case "biweekly":
                return t("businessBiweeklyOff", { day, date: rule.anchor });
            case "market":
                return t("businessMarketOnly", { day, dates: rule.open_days.join(", ") });
        }
    }

    function formatTime(time: string, day: Extract<DayHours, { closed: false }>) {
        return day.close < day.open && time < day.open ? t("businessNextDay", { time }) : time;
    }

    function dayHours(day?: DayHours) {
        if (!day) return t("business_unknown");
        if (day.closed) return t("businessRegularDayOff");
        if (is24HourDay(day)) return t("businessAllDay");
        if (day.open === day.close) return t("business_unknown");
        return `${day.open}–${formatTime(day.close, day)}`;
    }

    return (
        <section className="restaurant-hours">
            <h4>{t("businessHours")}</h4>
            <span className="restaurant-hours-status" data-status={status} role="status">
                {t(`business_${status}`)}
            </span>
            {overnightUntil && <p>{t("businessOvernightUntil", { time: overnightUntil })}</p>}
            {hasSchedule && (
                <>
                    <p className="restaurant-hours-row">
                        <span>{t("businessToday", { day: t(`businessDay_${today}`) })}</span>
                        <strong>{todayHours?.temporary ? t("businessTemporaryClosure") : dayHours(todayHours)}</strong>
                    </p>
                    {!!upcoming?.length && (
                        <div className="restaurant-closures">
                            <strong>{t("businessTemporaryClosure")}</strong>
                            <ul>{upcoming.map(date => <li key={date}><time dateTime={date}>{date}</time></li>)}</ul>
                        </div>
                    )}
                    {!!hours?.closures?.length && (
                        <div className="restaurant-closures">
                            <strong>{t("businessClosures")}</strong>
                            <ul>
                                {hours.closures.map((rule, index) => (
                                    <li key={index}>
                                        {formatRule(rule)}
                                        {rule.type === "monthly" && rule.shift_holiday && (
                                            <small>{t("businessShiftHoliday")}</small>
                                        )}
                                        {!!rule.except_dates?.length && (
                                            <small>
                                                {t("businessExceptDates", {
                                                    dates: rule.except_dates.join(", "),
                                                })}
                                            </small>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    <details>
                        <summary>{t("businessWeekly")}</summary>
                        <ul>
                            {weekdays.map(({ key }) => {
                                const day = hours?.[key];
                                return (
                                    <li key={key} aria-current={key === today ? "date" : undefined}>
                                        <div className="restaurant-hours-row">
                                            <span>{t(`businessDay_${key}`)}</span>
                                            <span>{dayHours(day)}</span>
                                        </div>
                                        {day && !day.closed && day.break_start && day.break_end && (
                                            <div className="restaurant-hours-row restaurant-hours-note">
                                                <span>{t("businessBreakTime")}</span>
                                                <span>
                                                    {formatTime(day.break_start, day)}–
                                                    {formatTime(day.break_end, day)}
                                                </span>
                                            </div>
                                        )}
                                        {day && !day.closed && day.last_order && (
                                            <div className="restaurant-hours-row restaurant-hours-note">
                                                <span>{t("businessLastOrder")}</span>
                                                <span>{formatTime(day.last_order, day)}</span>
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </details>
                </>
            )}
        </section>
    );
}
