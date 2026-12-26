import test from "node:test";
import assert from "node:assert/strict";
import { distanceMeters } from "../src/features/explore/distance.ts";
test("거리 계산과 좌표 누락 처리", () => {
    const center = {latitude: 37, longitude: 127};
    assert.equal(distanceMeters(center,center), 0);
    assert.equal(Math.round(distanceMeters(center,{...center,latitude: 37.01})), 1112);
    assert.equal(distanceMeters(center,{...center,latitude: null}), Infinity);
});
