import { test } from "node:test";
import assert from "node:assert/strict";
import { searchRoutePoints } from "./routePointController.js";

function response() {
    return {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; },
    };
}

function mockSearch(t, reply) {
    const original = process.env.KAKAO_REST_API_KEY;
    process.env.KAKAO_REST_API_KEY = "test";
    t.after(() => {
        if (original === undefined) delete process.env.KAKAO_REST_API_KEY;
        else process.env.KAKAO_REST_API_KEY = original;
    });
    return t.mock.method(globalThis, "fetch", reply);
}

test("잘못된 장소 검색어는 외부 API를 호출하지 않는다", async t => {
    const request = mockSearch(t, () => { throw new Error(); });
    for (const q of ["  ", "가".repeat(101), ["서울"]]) {
        const result = await searchRoutePoints({ query: { q } }, response());
        assert.equal(result.statusCode, 400);
    }
    assert.equal(request.mock.callCount(), 0);
});

test("도로명 주소가 없으면 지번 주소를 사용하고 유효한 좌표만 전달한다", async t => {
    const request = mockSearch(t, () => Response.json({ documents: [
        { id: "1", place_name: "서울역", address_name: "서울", category_name: "역", x: "126.97", y: "37.55" },
        { id: "2", x: "120", y: "91" },
        { id: "3", x: "", y: null },
    ] }));
    const result = await searchRoutePoints({ query: { q: " 서울역 " } }, response());
    assert.equal(request.mock.calls[0].arguments[0].searchParams.get("query"), "서울역");
    assert.deepEqual(result.body, [
        { id: "1", kind: "place", name: "서울역", address: "서울", road: "", lot: "서울", category: "역", latitude: 37.55, longitude: 126.97 },
    ]);
});

test("장소 검색 장애가 발생해도 주소와 지번은 정상 반환한다", async t => {
    const request = mockSearch(t, url => url.pathname.endsWith("/address.json")
        ? Response.json({ documents: [{
            address_name: "서울 중구 세종대로 110", address_type: "ROAD_ADDR",
            address: { address_name: "서울 중구 태평로1가 31" }, x: "126.97", y: "37.56",
        }] })
        : new Response(null, { status: 503 }));
    const result = await searchRoutePoints({ query: { q: "세종대로 110" } }, response());
    assert.equal(request.mock.callCount(), 2);
    assert.equal(result.statusCode, 200);
    assert.equal(result.body[0].road, "서울 중구 세종대로 110");
    assert.equal(result.body[0].lot, "서울 중구 태평로1가 31");
});

test("외부 검색 오류는 빈 결과와 구분한다", async t => {
    mockSearch(t, () => new Response(null, { status: 503 }));
    const result = await searchRoutePoints({ query: { q: "서울역" } }, response());
    assert.equal(result.statusCode, 502);
    assert.deepEqual(result.body, { code: "SEARCH_UNAVAILABLE" });
});
