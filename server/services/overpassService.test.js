import assert from "node:assert/strict";
import test from "node:test";
import { getWalkwaysBetween, WalkwayProviderError } from "./overpassService.js";

const seoul = { latitude: 37.57, longitude: 126.98 };

test("국내 요청은 아시아 서버를 먼저 사용하고 오류 페이지를 받으면 다른 서버로 전환한다", async t => {
    const hosts = [];
    const ways = [{ id: 1 }];
    t.mock.method(globalThis, "fetch", async url => {
        hosts.push(new URL(url).hostname);
        if (hosts.length === 1) return new Response("<html>Error</html>", { headers: { "Content-Type": "text/html" } });
        return Response.json({ elements: ways });
    });
    const end = { ...seoul, latitude: 37.58 };
    const first = getWalkwaysBetween(seoul, end);
    assert.equal(first, getWalkwaysBetween(end, seoul));
    assert.deepEqual(await first, ways);
    assert.deepEqual(await getWalkwaysBetween(seoul, end), ways);
    assert.deepEqual(hosts, ["ovp.dresel.systems", "overpass-api.de"]);
});

test("제공 서버가 모두 실패해도 다음 조회에서 다시 시도할 수 있다", async t => {
    let available = false;
    t.mock.method(globalThis, "fetch", async () => available
        ? Response.json({ elements: [] })
        : new Response("busy", { status: 502 }));
    const end = { ...seoul, latitude: 37.59 };
    await assert.rejects(getWalkwaysBetween(seoul, end), WalkwayProviderError);
    available = true;
    assert.deepEqual(await getWalkwaysBetween(seoul, end), []);
});
