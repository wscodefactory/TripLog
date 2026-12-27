import { is24HourDay, type BusinessHours, type DayHours, type Weekday } from "../Restaurant.ts";
import { hoursOnDate } from "./closureCalendar.ts";

const seoulClock = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Seoul",
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
});

function minutes(time: string) {
    const [hour, minute] = time.split(":").map(Number);
    return hour * 60 + minute;
}

function activeStatus(day: DayHours | undefined, now: number) {
    if (!day || day.closed) return null;

    const open = minutes(day.open);

    function onTimeline(time: string) {
        const value = minutes(time);
        return value < open ? value + 1440 : value;
    }

    if (now < open || now >= onTimeline(day.close)) return null;

    // A 24-hour restaurant can stop taking orders before its break and resume afterwards.
    if (day.last_order && now >= onTimeline(day.last_order)) {
        const cutoffEndsAtBreak = is24HourDay(day) && day.break_start && day.break_end
            && day.last_order <= day.break_start && now >= onTimeline(day.break_start);
        if (!cutoffEndsAtBreak) return "orderClosed";
    }

    if (
        day.break_start && day.break_end &&
        now >= onTimeline(day.break_start) && now < onTimeline(day.break_end)
    ) {
        return "onBreak";
    }

    return "open";
}

export function getBusinessInfo(hours: BusinessHours | null, now = new Date()) {
    const parts = Object.fromEntries(
        seoulClock.formatToParts(now).map(part => [part.type, part.value])
    );

    const today = parts.weekday.toLowerCase() as Weekday;
    const date = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
    const current = Number(parts.hour) * 60 + Number(parts.minute);
    const day = hoursOnDate(hours, date);

    const previousDay = hoursOnDate(hours, new Date(date.getTime() - 86_400_000));
    const activeToday = activeStatus(day, current);
    // A full-date closure also overrides the previous evening's overnight service.
    const activeYesterday = day?.temporary ? null : activeStatus(previousDay, current + 1440);
    const overnightUntil = !activeToday && activeYesterday && previousDay && !previousDay.closed
        ? previousDay.close : null;

    function status() {
        if (activeToday) return activeToday;
        if (activeYesterday) return activeYesterday;
        if (!day) return "unknown";
        if (day.closed) return "dayOff";
        if (day.open === day.close) return "unknown";
        return current < minutes(day.open) ? "beforeOpen" : "closed";
    }

    const dateKey = parts.year + "-" + parts.month + "-" + parts.day;
    return { today, dateKey, day, status: status(), overnightUntil } as const;
}

export function getBusinessStatus(hours: BusinessHours | null, now = new Date()) {
    return getBusinessInfo(hours, now).status;
}
