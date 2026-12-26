import test from "node:test";
import assert from "node:assert/strict";
import {sum} from "../src/features/journal/sum.ts";
test("이전 기록과 새 경비의 합계", () => {
    assert.equal(sum(), 0);
    assert.equal(sum([12000, 5000, 3000, 0]), 20000);
});
