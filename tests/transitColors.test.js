import assert from "node:assert/strict";
import test from "node:test";
import { routeColors } from "../src/features/routes/map/routeLines.ts";
import { transitColor } from "../src/features/routes/transit/transitColors.ts";

function ride(type, vehicles, point = [126.978, 37.5665]) {
    return { properties: { type, vehicles }, path: { points: [point] } };
}

test("같은 호선 번호도 승차 지역에 따라 다르게 표시한다", () => {
    const first = [{ name: "1호선", type: "일반" }];
    assert.equal(transitColor(ride("SUBWAY", first)), "#0052a4");
    assert.equal(transitColor(ride("SUBWAY", first, [129.041, 35.115])), "#f06a00");
    assert.equal(transitColor(ride("SUBWAY", [{ name: "인천1호선" }])), "#7ca8d5");
});

test("급행과 일반은 같은 노선색을 쓰고 이름이 다른 노선을 구분한다", () => {
    for (const type of ["일반", "급행"]) {
        assert.equal(transitColor(ride("SUBWAY", [{ type, name: "9호선" }])), "#bdb092");
    }
    assert.equal(transitColor(ride("SUBWAY", [{ name: "2호선" }])), "#00a84d");
    assert.equal(transitColor(ride("SUBWAY", [{ name: "신분당선" }])), "#d4003b");
    assert.equal(transitColor(ride("SUBWAY", [{ name: "수인분당선" }])), "#f5a200");
});

test("버스 공통 구간은 첫 노선을 따르고 다른 후보의 색도 구분한다", () => {
    const trunk = { name: "303", type: "간선" };
    const local = { name: "2311", type: "지선" };
    const bus = ride("BUS", [trunk, local]);
    assert.equal(transitColor(bus), "#3164d9");
    assert.equal(transitColor(bus, local), "#339b35");
    assert.equal(transitColor(bus, { name: "9409", type: "광역" }), "#e13235");
});

test("도보와 차량은 파란색이고 식별할 수 없는 구간은 기본색을 쓴다", () => {
    assert.equal(routeColors.driving, "#0054d8");
    assert.equal(transitColor(ride("WALKING")), routeColors.walking);
    assert.equal(transitColor(ride("BUS", [])), routeColors.transit);
    assert.equal(transitColor(ride("SUBWAY", [{ name: "미상" }])), routeColors.transit);
});

test("지행역에서 강변역까지 환승할 때 각 구간의 노선색을 유지한다", () => {
    const metro = name => ride("SUBWAY", [{ name, type: "일반" }]);
    const bus = (name, type) => ride("BUS", [{ name, type }]);
    const legs = [metro("1호선"), metro("7호선"), metro("5호선"), bus("95", "일반")];
    assert.deepEqual(legs.map(step => transitColor(step)), ["#0052a4", "#747f00", "#996cac", "#339b35"]);
    assert.equal(transitColor(bus("G2001", "직행")), "#e13235");
    assert.equal(transitColor(bus("3002", "시외")), "#d7559f");
});
