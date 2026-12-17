import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeRoutePoints } from "../shared/routePoints.js";
import { addRecentPoint, readRecentPoints, saveRecentPoints } from "../src/features/routes/recentRoutePoints.ts";

const hall = {
    address_name: "서울 중구 태평로1가 31", address_type: "REGION_ADDR", x: "126.9782", y: "37.56658",
    address: { address_name: "서울 중구 태평로1가 31" },
    road_address: { address_name: "서울 중구 세종대로 110", building_name: "서울특별시청" },
};
const place = {
    id: "1", place_name: "서울특별시청", address_name: hall.address_name,
    road_address_name: hall.road_address.address_name, x: hall.x, y: hall.y,
};

test("상세 주소가 먼저 나오고 장소와 지명은 유지하며 중복은 제거한다", () => {
    const region = { address_type: "REGION", address_name: "서울", x: "127", y: "37" };
    const rows = mergeRoutePoints([place, place], [region, hall, hall]);
    assert.deepEqual(rows.map(row => row.kind), ["address", "place", "address"]);
    assert.equal(rows[0].name, place.road_address_name);
    assert.equal(rows[0].building, "서울특별시청");
    assert.equal(rows[1].lot, hall.address_name);
    assert.equal(rows[0].longitude, Number(hall.x));
    assert.equal(rows[0].latitude, Number(hall.y));
});

test("도로명이 없는 지번도 검색하고 좌표가 잘못되면 제외한다", () => {
    const rows = mergeRoutePoints([{ ...place, x: " " }], [
        { ...hall, x: "181" }, { ...hall, y: null }, { ...hall, road_address: null },
    ]);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].name, hall.address_name);
});

test("최근 검색에서 GPS는 제외하고 같은 주소는 갱신하되 직접 찍은 핀은 구분한다", () => {
    const [address] = mergeRoutePoints([], [hall]);
    let recent = addRecentPoint([], address);
    recent = addRecentPoint(recent, { ...address, latitude: 37.56637 });
    recent = addRecentPoint(recent, { ...address, isCurrentLocation: true });
    assert.equal(recent.length, 1);
    assert.equal(recent[0].latitude, 37.56637);
    recent = addRecentPoint(recent, { ...address, kind: "pin" });
    assert.equal(recent.length, 2);
    for (let i = 0; i < 7; i++) recent = addRecentPoint(recent, { name: "P" + i, latitude: 36+i/10, longitude: 127 });
    assert.equal(recent.length, 6);
    assert.equal(recent[0].name, "P6");
});

test("최근 검색은 키별로 삭제하고 손상된 내용과 차단된 저장소를 처리한다", t => {
    const saved = new Map([["invalid", "{"]]);
    const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
        setItem: (k,v) => saved.set(k,v), getItem: k => saved.get(k), removeItem: k => saved.delete(k),
    }});
    t.after(() => {
        if (original) Object.defineProperty(globalThis, "localStorage", original);
        else delete globalThis.localStorage;
    });
    const items = mergeRoutePoints([], [hall]);
    saveRecentPoints("account", items);
    assert.deepEqual(readRecentPoints("account"), items);
    assert.deepEqual(readRecentPoints("guest"), []);
    assert.deepEqual(readRecentPoints("invalid"), []);
    saveRecentPoints("account", []);
    assert.equal(saved.has("account"), false);
    Object.defineProperty(globalThis, "localStorage", { configurable:true, get() { throw Error(); } });
    assert.deepEqual(readRecentPoints("account"), []);
    assert.doesNotThrow(() => saveRecentPoints("account", items));
});
