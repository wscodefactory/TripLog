import { test } from "node:test";
import assert from "node:assert/strict";
import { setImmediate as settle } from "node:timers/promises";
import { changeHistory, createSearchHistory } from "../src/features/history/searchHistory.ts";

const hall = { name: "서울시청", latitude: 37.5665, longitude: 126.978 };
const term = value => ({ type: "rememberTerm", term: value });
const point = value => ({ type: "rememberPoint", point: value });
const empty = { route_points: null, search_terms: null };

function storage() {
    const values = new Map();
    return {
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
        removeItem: key => values.delete(key),
    };
}

function setup(t, row = null) {
    for (const key of ["localStorage", "sessionStorage"]) {
        const original = Object.getOwnPropertyDescriptor(globalThis, key);
        Object.defineProperty(globalThis, key, { configurable: true, value: storage() });
        t.after(() => {
            if (original) Object.defineProperty(globalThis, key, original);
            else delete globalThis[key];
        });
    }
    const listeners = new Set();
    let revision = 0;
    const remote = {
        read: async () => row,
        async write(lists, previous) {
            if (previous !== row?.revision) return null;
            row = { ...lists, revision: String(++revision) };
            listeners.forEach(refresh => refresh());
            return row.revision;
        },
        watch(refresh) {
            listeners.add(refresh);
            return () => listeners.delete(refresh);
        },
    };
    function device(owner = "one") {
        const store = createSearchHistory(owner, owner === "guest" ? null : remote);
        let state = store.initial;
        const stop = store.start(next => { state = next; });
        t.after(stop);
        return { ...store, stop, current: () => state };
    }
    return { device, remote };
}

test("검색어는 공백과 대소문자 중복을 정리하고 가장 최근 5개만 유지해요", () => {
    const state = ["서울", "부산", "제주", "Cafe", "인천", "대전", " cafe ", " "]
        .map(term).reduce(changeHistory, empty);
    assert.deepEqual(state.search_terms, ["cafe", "대전", "인천", "제주", "부산"]);
    assert.deepEqual(changeHistory(state, { type: "removeTerm", term: "제주" }).search_terms,
        ["cafe", "대전", "인천", "부산"]);
});

test("비회원 기록은 기기에만 남고 GPS 현재 위치는 저장하지 않아요", async t => {
    const { device, remote } = setup(t);
    const guest = device("guest");
    guest.dispatch(point(hall));
    guest.dispatch(term("서울"));
    const member = device();
    member.dispatch(point({ ...hall, isCurrentLocation: true }));
    await settle();
    assert.equal(await remote.read(), null);
    assert.deepEqual(device("guest").current().route_points, [hall]);
    assert.deepEqual(device("guest").current().search_terms, ["서울"]);
    assert.equal(member.current().search_terms, null);
});

test("처음 사용한 목록만 계정별로 가져오고 다른 기기에서 지운 기록은 되살리지 않아요", async t => {
    const { device, remote } = setup(t, { ...empty, search_terms: [], revision: "old" });
    localStorage.setItem("triplog-route-history:one", JSON.stringify([hall, { ...hall, isCurrentLocation: true }]));
    sessionStorage.setItem("triplog.queries.one", '["부산"]');
    sessionStorage.setItem("triplog.queries.two", '["여수"]');
    device();
    await settle();
    assert.deepEqual((await remote.read()).route_points, [hall]);
    assert.deepEqual((await remote.read()).search_terms, []);
    assert.equal(localStorage.getItem("triplog-route-history:one"), null);
    assert.equal(sessionStorage.getItem("triplog.queries.one"), null);
    assert.equal(sessionStorage.getItem("triplog.queries.two"), '["여수"]');
});

test("두 기기가 동시에 처음 저장해도 최신 목록에 각 동작을 반영해요", async t => {
    const { device } = setup(t);
    const a = device();
    const b = device();
    await settle();
    a.dispatch(term("서울"));
    b.dispatch(term("제주"));
    a.dispatch(point(hall));
    await settle();
    assert.deepEqual(a.current(), b.current());
    assert.deepEqual(b.current().search_terms, ["제주", "서울"]);
    assert.deepEqual(b.current().route_points, [hall]);
    b.dispatch({ type: "removeTerm", term: "서울" });
    a.dispatch({ type: "removePoint" });
    await settle();
    assert.deepEqual(a.current(), { status: "ready", route_points: [], search_terms: ["제주"] });
    assert.deepEqual(a.current(), b.current());
});

test("저장 실패 후 다시 시도하면 다른 기기의 변경도 유지해요", async t => {
    const { device, remote } = setup(t);
    const a = device();
    await settle();
    const write = remote.write;
    remote.write = async () => { throw Error("offline"); };
    a.dispatch(term("남산"));
    await settle();
    assert.equal(a.current().status, "error");
    assert.deepEqual(a.current().search_terms, ["남산"]);
    remote.write = write;
    a.stop();
    const b = device();
    b.dispatch(point(hall));
    await settle();
    let result;
    const stop = a.start(next => { result = next; });
    await settle();
    assert.deepEqual(result, { status: "ready", search_terms: ["남산"], route_points: [hall] });
    stop();
});

test("계정이 바뀌면 이전 조회 응답이 도착해도 저장하지 않아요", async t => {
    const { device, remote } = setup(t);
    const a = device();
    a.dispatch(term("시청"));
    a.stop();
    await settle();
    assert.equal(await remote.read(), null);
});
