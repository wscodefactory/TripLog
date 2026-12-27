import { test } from "node:test";
import assert from "node:assert/strict";
import { setImmediate as settle } from "node:timers/promises";
import { changeHistory, createSearchHistory } from "../src/features/history/searchHistory.ts";

const hall = { name: "서울시청", latitude: 37.5665, longitude: 126.978 };
const term = value => ({ type: "rememberTerm", term: value });
const point = value => ({ type: "rememberPoint", point: value });
const empty = { itineraries: null, admin_place_category: null, language_preference: null, theme: null, route_points: null, search_terms: null, course_keys: null, recent_places: null };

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
    function device(owner = "one", isAdmin = false) {
        const store = createSearchHistory(owner, owner === "guest" ? null : remote, isAdmin);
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
    assert.deepEqual(a.current(), { ...empty, status: "ready", route_points: [], search_terms: ["제주"] });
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
    assert.deepEqual(result, { ...empty, status: "ready", search_terms: ["남산"], route_points: [hall] });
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

const palace = "attractions/1";
const cafe = "restaurants/198";
const park = "attractions/27";
const add = key => ({type:"addStop", key});
const remove = key => ({type:"removeStop", key});
const move = (key, target, after) => ({type:"moveStop", key, target, after});

test("기존 계정의 코스만 가져오고, 저장이 확인되어야 기기 원본을 정리해요", async t => {
    const {remote,device} = setup(t);
    localStorage.setItem("triplog:course:one", JSON.stringify([palace, cafe, palace, "invalid", 12]));
    localStorage.setItem("triplog:course:two", JSON.stringify([park]));
    const write = remote.write;
    remote.write = async () => {throw Error("offline");};
    const a = device();
    await settle();
    assert.equal(a.current().status, "error");
    assert.ok(localStorage.getItem("triplog:course:one"));
    remote.write = write;
    a.refresh();
    await settle();
    assert.deepEqual((await remote.read()).course_keys, [palace, cafe]);
    assert.equal(localStorage.getItem("triplog:course:one"), null);
    assert.equal(localStorage.getItem("triplog:course:two"), JSON.stringify([park]));
});

test("동시에 추가한 코스, 순서 변경과 검색어가 양쪽에 반영되고 삭제한 장소는 부활하지 않아요", async t => {
    const {device} = setup(t);
    const a = device(), b = device();
    await settle();
    a.dispatch(add(palace));
    b.dispatch(add(cafe));
    await settle();
    assert.deepEqual(b.current().course_keys,[palace,cafe]);
    b.dispatch(move(cafe,palace,false));
    a.dispatch(add(park));
    a.dispatch(term("동시 검색"));
    await settle();
    assert.deepEqual(a.current().course_keys,[cafe,palace,park]);
    assert.deepEqual(b.current(), a.current());
    a.dispatch(remove(cafe));
    b.dispatch(move(cafe,park,true));
    await settle();
    assert.deepEqual(b.current().course_keys,[palace,park]);
    assert.deepEqual(b.current().search_terms,["동시 검색"]);
    assert.deepEqual(a.current(),b.current());
});

test("계정에서 모두 삭제한 코스를 오래된 기기 값으로 덮어쓰지 않아요", async t => {
    const {device,remote} = setup(t,{...empty,course_keys:[],revision:"old"});
    localStorage.setItem("triplog:course:one", JSON.stringify([cafe]));
    const a = device();
    await settle();
    assert.deepEqual(a.current().course_keys,[]);
    assert.equal((await remote.read()).revision,"old");
});

const view = key => ({type:"viewPlace",key});
const clearPlaces = {type:"clearPlaces"};

test("최근 본 장소는 중복 없이 최신순으로 여덟 개만 남겨요", () => {
    const keys = Array.from({length:10}, (_, i) => "attractions/" + (i + 1));
    const state = [...keys, keys[4], "unknown/1", "restaurants/-4"].map(view).reduce(changeHistory, empty);
    assert.deepEqual(state.recent_places, [5,10,9,8,7,6,4,3].map(n => "attractions/"+n));
});

test("비회원과 다른 계정의 최근 장소를 가져오지 않고, 계정의 이전 목록에 신규 방문을 반영해요", async t => {
    const {device,remote} = setup(t);
    device("guest").dispatch(view(park));
    localStorage.setItem("triplog:recent:one", JSON.stringify([palace]));
    localStorage.setItem("triplog:recent:two", JSON.stringify([park]));
    const a = device();
    a.dispatch(view(cafe));
    await settle();
    assert.deepEqual((await remote.read()).recent_places,[cafe,palace]);
    assert.equal(localStorage.getItem("triplog:recent:one"),null);
    assert.equal(localStorage.getItem("triplog:recent:two"),JSON.stringify([park]));
    assert.deepEqual(device("guest").current().recent_places,[park]);
    assert.deepEqual(a.current().course_keys,null);
});

test("다른 기기에서 전체 삭제하면 코스와 검색은 유지하고 예전 방문 기록은 복원하지 않아요", async t => {
    const {device,remote} = setup(t);
    const a = device(), b = device();
    await settle();
    a.dispatch(view(palace));
    b.dispatch(view(cafe));
    a.dispatch(add(park));
    b.dispatch(term("경복궁"));
    await settle();
    assert.deepEqual(b.current().recent_places,[cafe,palace]);
    b.dispatch(clearPlaces);
    await settle();
    assert.deepEqual(a.current().recent_places,[]);
    assert.deepEqual(a.current().course_keys,[park]);
    assert.deepEqual(a.current().search_terms,["경복궁"]);
    localStorage.setItem("triplog:recent:one", JSON.stringify([park]));
    const c = device();
    await settle();
    assert.deepEqual(c.current().recent_places,[]);
    assert.deepEqual((await remote.read()).recent_places,[]);
});

test("기존 다크 모드는 최초에만 가져오고 계정에서 선택한 테마는 비회원 설정을 바꾸지 않아요", async t => {
    const {device, remote} = setup(t);
    localStorage.setItem("triplog-theme","dark");
    const a = device();
    await settle();
    assert.equal((await remote.read()).theme, "dark");
    const b = device();
    await settle();
    b.dispatch({type:"setTheme",theme:"light"});
    a.dispatch(add(palace));
    await settle();
    assert.equal(a.current().theme,"light");
    assert.equal(b.current().theme,"light");
    assert.deepEqual(b.current().course_keys,[palace]);
    assert.equal(device("guest").current().theme,"dark");
    const c = device();
    await settle();
    assert.equal(c.current().theme,"light");
});

test("계정 언어는 수동 선택과 자동 모드를 동기화하고 기기별 언어를 따를 수 있어요", async t => {
    const {device,remote} = setup(t);
    localStorage.setItem("triplog.languagePreference","ja");
    const a = device();
    await settle();
    assert.equal(a.current().language_preference,"ja");
    const b = device();
    await settle();
    a.dispatch({type:"setLanguage",preference:"auto"});
    b.dispatch({type:"setTheme",theme:"dark"});
    await settle();
    assert.equal(b.current().language_preference,"auto");
    assert.equal(a.current().theme,"dark");
    assert.equal((await remote.read()).language_preference,"auto");
    assert.equal(device("guest").current().language_preference,"ja");
    const {deviceLanguage} = await import("../src/i18n/languagePreference.ts");
    assert.equal(deviceLanguage(["ko-KR"]),"ko");
    assert.equal(deviceLanguage(["ja-JP"]),"ja");
    assert.equal(deviceLanguage(["fr-FR"]),"en");
});

test("관리자 탭은 관리자 로그인 때만 가져오고 계정에 저장된 선택을 우선해요", async t => {
    const { device, remote } = setup(t);
    const key = "triplog-place-category";
    sessionStorage.setItem(key, "restaurants");
    for (const user of [device("guest"), device("member")]) {
        user.dispatch({ type: "setAdminCategory", category: "attractions" });
        await settle();
        assert.equal(user.current().admin_place_category, null);
    }
    assert.equal(await remote.read(), null);
    assert.equal(sessionStorage.getItem(key), "restaurants");
    const admin = device("admin", true);
    await settle();
    assert.equal((await remote.read()).admin_place_category, "restaurants");
    assert.equal(sessionStorage.getItem(key), null);
    admin.stop();
    sessionStorage.setItem(key, "attractions");
    const next = device("admin", true);
    await settle();
    assert.equal(next.current().admin_place_category, "restaurants");
    assert.equal(sessionStorage.getItem(key), null);
});

test("관리자 탭과 다른 기기의 설정을 함께 저장하고 다시 접속해도 복원해요", async t => {
    const { device, remote } = setup(t);
    const a = device("admin", true);
    const b = device("admin", true);
    await settle();
    a.dispatch({ type: "setAdminCategory", category: "restaurants" });
    b.dispatch({ type: "setTheme", theme: "dark" });
    await settle();
    assert.equal(b.current().admin_place_category, "restaurants");
    assert.equal(a.current().theme, "dark");
    b.dispatch({ type: "setAdminCategory", category: "attractions" });
    await settle();
    assert.equal(a.current().admin_place_category, "attractions");
    const fresh = device("admin", true);
    await settle();
    assert.deepEqual(fresh.current(), a.current());
    assert.equal((await remote.read()).admin_place_category, "attractions");
});

test("관리자 탭 이전에 실패하면 기존 선택을 보존하고 재시도해요", async t => {
    const { device, remote } = setup(t);
    const key = "triplog-place-category";
    sessionStorage.setItem(key, "restaurants");
    const write = remote.write;
    remote.write = async () => { throw new Error("offline"); };
    const admin = device("admin", true);
    await settle();
    assert.equal(admin.current().status, "error");
    assert.equal(sessionStorage.getItem(key), "restaurants");
    remote.write = write;
    admin.refresh();
    await settle();
    assert.equal((await remote.read()).admin_place_category, "restaurants");
    assert.equal(sessionStorage.getItem(key), null);
});
