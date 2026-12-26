import test from "node:test";
import assert from "node:assert/strict";
import { getBusinessStatus } from "../src/features/restaurants/hours/getBusinessStatus.ts";

const hours = {
    mon: {closed: false, open: "10:00", close: "22:00", last_order: "21:00", break_start: "15:00", break_end: "17:00"},
    tue: {closed: true},
    wed: {closed: false, open: "18:00", close: "02:00", last_order: "01:30"},
};
for (const [date, expected] of [
    ["05T09:59", "beforeOpen"], ["05T10:00", "open"], ["05T15:00", "onBreak"],
    ["05T17:00", "open"], ["05T21:00", "orderClosed"], ["05T22:00", "closed"],
    ["06T01:00", "dayOff"], ["08T00:30", "open"], ["08T01:30", "orderClosed"], ["09T12:00", "unknown"],
]) {
    test("Arrival in Seoul " + date, () => {
        assert.equal(getBusinessStatus(hours, new Date("2026-01-" + date + ":00+09:00")), expected);
    });
}
