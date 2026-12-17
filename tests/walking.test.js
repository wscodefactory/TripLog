import test from "node:test";
import assert from "node:assert/strict";
import { appendPosition, reliableFix, trackDistance, createFixFilter } from "../src/features/routes/walking/walkingGps.ts";
import { measureWalkingPath, estimateWalk, walkingSeconds } from "../src/features/routes/walking/walkingNavigation.ts";
import { transitWalkingMeters } from "../src/features/routes/transit/transitWalking.ts";

const fix = (time, meters, accuracy = 5) => ({
    timestamp: time * 1000,
    coords: { latitude: 37.5 + meters / 111195, longitude: 127, accuracy },
});

test("오차가 크거나 오래되거나 미래인 위치는 사용하지 않는다", () => {
    assert.ok(reliableFix(fix(60, 0, 35), 60000));
    for (const f of [fix(60, 0, 36), fix(44, 0), fix(61, 0), fix(60, NaN), fix(60, 0, -1)]) {
        assert.equal(reliableFix(f, 60000), false);
    }
});

test("한 번 튄 GPS 위치는 마커와 진행률을 바꾸지 않고 연속된 이동은 허용한다", () => {
    const accept = createFixFilter();
    assert.deepEqual([fix(0,0),fix(1,400),fix(2,4),fix(5,500),fix(7,503)].map(accept),
        [true,false,true,false,true]);
});

test("GPS 흔들림·비정상 도약·신호 공백을 제외한 누적값이 저장 후에도 같다", () => {
    const track = [];
    const deltas = [fix(0,0),fix(1,1),fix(5,8),fix(6,600),fix(7,9),fix(80,600),fix(85,610)]
        .map(f => appendPosition(track, f));
    assert.equal(track.length, 4);
    assert.equal(Math.round(trackDistance(track)), 18);
    assert.equal(trackDistance(JSON.parse(JSON.stringify(track))), deltas.reduce((a,b) => a+b,0));
});

test("출발·도착 접근거리는 한 번씩만 반영하고 경로 진행과 속도에 따라 남은 시간이 바뀐다", () => {
    const points = [0, 1000].map(m => ({ lat: fix(0,m).coords.latitude, lon: 127 }));
    const route = { points, distance: 1000 };
    const access = { startMeters: 70, endMeters: 30 };
    const locate = measureWalkingPath(points);
    assert.equal(estimateWalk(route,access).total,1100);
    const midway = locate({ lat: fix(0,500).coords.latitude, lon: 127 },null);
    const estimate = estimateWalk(route,access,midway);
    assert.equal(Math.round(estimate.remaining),530);
    assert.equal(estimate.percent,51);
    assert.ok(walkingSeconds(estimate.remaining,5) < walkingSeconds(estimate.remaining,3));
    const last = { ...locate(points[1], null), destinationMeters: 12 };
    assert.equal(estimateWalk(route,access,last).remaining,12);
});

test("대중교통 도보 합계는 승하차 접근과 환승을 포함하고 누락된 값은 0으로 간주하지 않는다", () => {
    const step = (type,distance) => ({properties:{type,distance}});
    assert.equal(transitWalkingMeters(11696,[step("BUS",10997)]),699);
    assert.equal(transitWalkingMeters(15414,[step("SUBWAY",9800),step("WALKING",138),step("SUBWAY",5200)]),414);
    assert.equal(transitWalkingMeters(100,[step("BUS",100)]),null);
    assert.equal(transitWalkingMeters(100,[step("BUS",NaN)]),null);
});
