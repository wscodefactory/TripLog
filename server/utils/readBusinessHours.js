import { validateClosureRules, validDateList } from "./validateClosureRules.js";

const weekdays = new Set(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]);

const timePattern = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

function isClockTime(value) {
    return typeof value === "string" && timePattern.test(value);
}

function validateDayHours(entry) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
        return "요일별 일정은 객체로 입력해주세요.";
    }

    if (typeof entry.closed !== "boolean") {
        return "휴무 여부를 true 또는 false로 입력해주세요.";
    }

    if (entry.closed) {
        if (Object.keys(entry).some(key => key !== "closed")) {
            return "휴무일에는 영업시간을 입력할 수 없어요.";
        }
        return null;
    }

    const allDay = entry.open === "00:00" && entry.close === "24:00";
    if (!allDay && (!isClockTime(entry.open) || !isClockTime(entry.close))) {
        return "영업 시작과 종료 시간을 HH:MM 형식으로 입력해주세요.";
    }

    if (entry.open === entry.close) {
        return "영업 시작 시간과 종료 시간을 다르게 입력해 주세요.";
    }

    const openTime = businessDayMinutes(entry.open, entry.open, entry.close);
    const closeTime = businessDayMinutes(entry.close, entry.open, entry.close);

    if (entry.break_start !== undefined || entry.break_end !== undefined) {
        if (!isClockTime(entry.break_start) || !isClockTime(entry.break_end)) {
            return "브레이크타임 시작과 종료 시간을 모두 HH:MM 형식으로 입력해주세요.";
        }

        const start = businessDayMinutes(entry.break_start, entry.open, entry.close);
        const end = businessDayMinutes(entry.break_end, entry.open, entry.close);

        if (end <= start) {
            return "브레이크타임 종료는 시작보다 늦어야해요.";
        }


        if (start < openTime || end > closeTime) {
            return "브레이크타임은 영업시간 안에 입력해 주세요.";
        }
    }

    // if (entry.last_order !== undefined && !isClockTime(entry.last_order)) {
    //     return "라스트오더를 HH:MM 형식으로 입력해주세요.";
    // }
    if (entry.last_order !== undefined) {
        if (!isClockTime(entry.last_order)) {
            return "라스트오더를 HH:MM 형식으로 입력해주세요.";
        }

        const lastOrderTime = businessDayMinutes(entry.last_order, entry.open, entry.close);

        if (lastOrderTime < openTime || lastOrderTime > closeTime) {
            return "라스트오더는 영업시간 안에 입력해 주세요.";
        }
    }

    return null;
}

function businessDayMinutes(time, open, close) {
    const [hour, minute] = time.split(":").map(Number);
    const minutes = hour * 60 + minute;

    if (close < open && time < open) {
        return minutes + 24 * 60;
    }

    return minutes;
}


export function readBusinessHours(body) {
    if (!Object.hasOwn(body, "business_hours")) {
        return { details: {} };
    }

    const hours = body.business_hours;

    if (hours === null) {
        return { details: { business_hours: null } };
    }

    if (typeof hours !== "object" || Array.isArray(hours)) {
        return { error: "영업시간은 요일별로 입력해 주세요." };
    }

    const days = Object.keys(hours);

    if (days.length === 0) {
        return { details: { business_hours: null } };
    }

    for (const day of days) {
        if (day === "closed_dates") {
            if (!validDateList(hours.closed_dates)) {
                return { error: "임시휴무일은 중복 없이 YYYY-MM-DD 형식으로 입력해 주세요." };
            }
            continue;
        }
        if (day === "closures") {
            const error = validateClosureRules(hours.closures);
            if (error) return { error };
            continue;
        }
        if (!weekdays.has(day)) {
            return { error: `올바르지 않은 영업 요일이에요. (${day})` };
        }

        const error = validateDayHours(hours[day]);
        if (error) { 
            return { error: `${day}: ${error}` }; 
        }
    }

    return { details: { business_hours: hours } };
}
