const week = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const fields = {
    monthly: ["weeks", "shift_holiday"],
    biweekly: ["anchor"],
    market: ["open_days"],
};

function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(value + "T00:00:00Z");
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

function validList(values, valid) {
    return Array.isArray(values) && values.length > 0 && values.every(valid)
        && new Set(values).size === values.length;
}

export function validDateList(dates) {
    return validList(dates, validDate);
}

export function validateClosureRules(rules) {
    if (!Array.isArray(rules) || !rules.length) return "정기휴무 규칙을 입력해 주세요.";
    for (const rule of rules) {
        if (!rule || typeof rule.type !== "string" || !Object.hasOwn(fields, rule.type) || !week.includes(rule.weekday)) {
            return "휴무 유형과 요일을 확인해 주세요.";
        }
        const allowed = ["type", "weekday", "except_dates", ...fields[rule.type]];
        if (Object.keys(rule).some(key => !allowed.includes(key))) return "휴무 규칙 항목을 확인해 주세요.";
        if (rule.except_dates !== undefined && !validDateList(rule.except_dates)) {
            return "휴무 제외일은 중복 없이 YYYY-MM-DD 형식으로 입력해 주세요.";
        }
        if (rule.type === "monthly") {
            if (!validList(rule.weeks, n => [-1, 1, 2, 3, 4, 5].includes(n))) {
                return "매월 쉬는 주차를 선택해 주세요.";
            }
            if (rule.shift_holiday !== undefined && typeof rule.shift_holiday !== "boolean") {
                return "공휴일 이월 여부를 확인해 주세요.";
            }
        }
        if (rule.type === "biweekly" && (!validDate(rule.anchor)
            || week[new Date(rule.anchor + "T00:00:00Z").getUTCDay()] !== rule.weekday)) {
            return "격주 휴무의 기준일은 선택한 요일에 실제로 쉬는 날짜여야 해요.";
        }
        if (rule.type === "market" && !validList(rule.open_days, n => Number.isInteger(n) && n >= 1 && n <= 31)) {
            return "장날은 1~31 사이의 날짜를 중복 없이 입력해 주세요.";
        }
    }
    return null;
}
