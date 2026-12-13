import assert from "node:assert/strict";
import test from "node:test";
import { getWalkingEntrances } from "./walkingEntrances.js";

const end = { name: "서울역", category: "교통,수송 > 기차,철도 > 기차역", latitude: 37.554, longitude: 126.971 };

test("철도역 보행 출입구만 채택하고 지하철 출구·주차장·이웃 시설·원거리 동명 시설은 제외한다", async t => {
    const oldKey = process.env.KAKAO_REST_API_KEY;
    process.env.KAKAO_REST_API_KEY = "test";
    t.after(() => {
        if (oldKey === undefined) delete process.env.KAKAO_REST_API_KEY;
        else process.env.KAKAO_REST_API_KEY = oldKey;
    });
    t.mock.method(globalThis, "fetch", async url => {
        if (new URL(url).hostname !== "dapi.kakao.com") return Response.json({ elements: [] });
        const gate = (place_name, y = end.latitude) => ({ place_name, category_name: "교통,수송 > 입출구", x: end.longitude, y });
        return Response.json({ documents: [
            gate("서울역 서부출입구"), gate("서울역 주차장입구"), gate("서울역 1호선 1번출구"),
            gate("서울역빌딩 정문"), gate("서울역 동문", 38),
        ] });
    });
    assert.deepEqual((await getWalkingEntrances(end)).map(p => p.name), ["서울역 서부출입구"]);
});

test("좌표·일반 장소·이미 선택한 출입구는 시설 검색을 생략한다", async t => {
    const fetch = t.mock.method(globalThis, "fetch");
    for (const place of [{}, { ...end, category: "음식점" }, { ...end, walkingEntrance: true }]) {
        assert.deepEqual(await getWalkingEntrances(place), []);
    }
    assert.equal(fetch.mock.callCount(), 0);
});
