import test from "node:test";
import assert from "node:assert/strict";
import { getBusinessInfo, getBusinessStatus } from "../src/features/restaurants/hours/getBusinessStatus.ts";
import { readBusinessHours } from "../server/utils/readBusinessHours.js";

const regular = { closed: false, open: "08:00", close: "14:00", last_order: "13:30" };
const hours = {
    mon: regular, tue: regular, wed: regular, thu: regular, fri: regular, sat: regular, sun: regular,
    closed_dates: ["2026-12-29", "2027-01-01", "2027-01-07"],
};

test("Temporary closures cover only the specified Seoul calendar dates", () => {
    for (const date of hours.closed_dates) {
        for (const time of ["00:00", "08:00", "12:00", "13:30", "23:59"]) {
            const info = getBusinessInfo(hours, new Date(date + "T" + time + ":00+09:00"));
            assert.equal(info.dateKey, date);
            assert.equal(info.status, "dayOff");
            assert.equal(info.day.temporary, true);
        }
        const noon = Date.parse(date + "T12:00:00+09:00");
        for (const offset of [-1, 1, 7]) {
            assert.equal(getBusinessStatus(hours, new Date(noon + offset * 86400000)), "open");
        }
    }
    assert.equal(getBusinessStatus(hours, new Date("2026-12-29T15:00:00Z")), "beforeOpen");
    assert.equal(getBusinessStatus(hours, new Date("2026-12-30T04:30:00Z")), "orderClosed");
});

test("Temporary closures override overnight hours and exceptions to recurring rules", () => {
    const schedule = {
        ...hours,
        mon: { closed: false, open: "17:00", close: "02:00" },
        closures: [{ type: "monthly", weekday: "tue", weeks: [5], except_dates: ["2026-12-29"] }],
    };
    const midnight = new Date("2026-12-28T15:00:00Z");
    assert.equal(getBusinessStatus(schedule, new Date(+midnight - 1)), "open");
    assert.equal(getBusinessStatus(schedule, midnight), "dayOff");
    assert.equal(getBusinessInfo(schedule, midnight).overnightUntil, null);
    const { closed_dates, ...withoutDates } = schedule;
    assert.equal(getBusinessStatus(withoutDates, midnight), "open");
    assert.equal(getBusinessStatus(withoutDates, new Date("2026-12-29T03:00:00Z")), "open");
});

test("Server preserves valid dates and rejects invalid or duplicate temporary closures", () => {
    assert.deepEqual(readBusinessHours({ business_hours: hours }).details.business_hours, hours);
    for (const closed_dates of [[], null, "2027-01-01", ["2027-02-29"], ["2027-1-1"], ["2027-01-01", "2027-01-01"]]) {
        assert.match(readBusinessHours({ business_hours: { ...hours, closed_dates } }).error, /임시휴무/);
    }
});
