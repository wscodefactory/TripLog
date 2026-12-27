import type { BusinessHours, ClosureRule, DayHours } from "../Restaurant.ts";

// Civil dates use UTC midnight as a calendar coordinate, independent of the browser's time zone.
const DAY = 86_400_000;
const week = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

// Published Korean holiday calendar (월력요항), including substitute holidays.
// https://github.com/hyunbinseo/holidays-kr/tree/main/public
const holidayDates: Record<string, string> = {
    "2025": "01-01 01-27 01-28 01-29 01-30 03-01 03-03 05-05 05-06 06-03 06-06 08-15 10-03 10-05 10-06 10-07 10-08 10-09 12-25",
    "2026": "01-01 02-16 02-17 02-18 03-01 03-02 05-01 05-05 05-24 05-25 06-03 06-06 07-17 08-15 08-17 09-24 09-25 09-26 10-03 10-05 10-09 12-25",
    "2027": "01-01 02-06 02-07 02-08 02-09 03-01 05-01 05-03 05-05 05-13 06-06 07-17 07-19 08-15 08-16 09-14 09-15 09-16 10-03 10-04 10-09 10-11 12-25 12-27",
};

function iso(date: Date) {
    return date.toISOString().slice(0, 10);
}

function holiday(date: Date) {
    const key = iso(date);
    const year = holidayDates[key.slice(0, 4)];
    return year === undefined ? undefined : year.includes(key.slice(5));
}

function nominal(rule: ClosureRule, date: Date) {
    if (week[date.getUTCDay()] !== rule.weekday || rule.except_dates?.includes(iso(date))) return false;
    const day = date.getUTCDate();
    switch (rule.type) {
        case "biweekly":
            return (date.getTime() - Date.parse(rule.anchor)) % (14 * DAY) === 0;
        case "market":
            return !rule.open_days.includes(day);
        case "monthly":
            return rule.weeks.includes(Math.ceil(day / 7)) || (rule.weeks.includes(-1)
                && new Date(date.getTime() + 7 * DAY).getUTCMonth() !== date.getUTCMonth());
    }
}

function isClosure(rule: ClosureRule, date: Date): boolean | undefined {
    if (rule.except_dates?.includes(iso(date))) return false;
    if (rule.type !== "monthly" || !rule.shift_holiday) return nominal(rule, date);
    const todayHoliday = holiday(date);
    if (nominal(rule, date)) return todayHoliday === undefined ? undefined : !todayHoliday;
    // Only a working day can receive a closure moved from a holiday.
    if (todayHoliday || [0, 6].includes(date.getUTCDay())) return false;
    for (let time = date.getTime() - DAY; ; time -= DAY) {
        const prior = new Date(time);
        const wasHoliday = holiday(prior);
        if (wasHoliday === undefined) return undefined;
        if (wasHoliday && nominal(rule, prior)) return todayHoliday === undefined ? undefined : true;
        if (!wasHoliday && ![0, 6].includes(prior.getUTCDay())) return false;
    }
}

type ResolvedHours = DayHours & { temporary?: true };

export function hoursOnDate(hours: BusinessHours | null, date: Date): ResolvedHours | undefined {
    if (hours?.closed_dates?.includes(iso(date))) return { closed: true, temporary: true };
    const base = hours?.[week[date.getUTCDay()]];
    let uncertain = false;
    for (const rule of hours?.closures ?? []) {
        const result = isClosure(rule, date);
        if (result) return { closed: true };
        if (result === undefined) uncertain = true;
    }
    return uncertain && !base?.closed ? undefined : base;
}
