import assert from "node:assert/strict";
import test from "node:test";
import { lookupWalkways } from "./walkingController.js";

const cases = [
    { label: "기본 범위에서 연결되면 조회를 마친다", first: "connected", requests: 1, found: true },
    { label: "도착지에 보행로가 없으면 범위를 넓히지 않는다", first: "startOnly", requests: 1, found: false },
    { label: "출발지에 보행로가 없으면 범위를 넓히지 않는다", first: "endOnly", requests: 1, found: false },
    { label: "양쪽 보행로가 끊겼으면 넓은 범위에서 다시 연결한다", first: "isolated", second: "connected", requests: 2, found: true },
    { label: "넓은 범위에서도 끊겼으면 추가 조회를 멈춘다", first: "isolated", second: "isolated", requests: 2, found: false },
];

for (const [index, scenario] of cases.entries()) {
    test(scenario.label, async t => {
        // 각 사례는 별도의 조회 영역을 사용하므로 서버 캐시가 서로 겹치지 않아요.
        const lat = 37 + index / 10;
        const point = lon => ({ lat, lon });
        const start = { latitude: lat, longitude: 127 };
        const end = { latitude: lat, longitude: 127.02 };
        const left = { nodes: [1, 2], geometry: [point(127), point(127.001)] };
        const right = { nodes: [3, 4], geometry: [point(127.019), point(127.02)] };
        const bridge = { nodes: [2, 3], geometry: [point(127.001), point(127.019)] };
        const areas = { connected: [left, bridge, right], isolated: [left, right], startOnly: [left], endOnly: [right] };
        const bounds = [];
        t.mock.method(globalThis, "fetch", async (_url, { body }) => {
            if (_url.includes("/route/v1/foot/")) return Response.json({ code: "NoRoute" });
            const box = body.get("data").match(/\(([\d.,-]+)\);/)[1].split(",").map(Number);
            bounds.push(box);
            return Response.json({ elements: areas[bounds.length === 1 ? scenario.first : scenario.second] });
        });

        const result = await lookupWalkways({ body: { start, end } }, { json: data => data });
        assert.equal(bounds.length, scenario.requests);
        assert.equal(Boolean(result.route?.points.length), scenario.found);
        if (scenario.requests === 2) {
            const [initial, expanded] = bounds;
            assert.ok(expanded[0] < initial[0] && expanded[1] < initial[1]);
            assert.ok(expanded[2] > initial[2] && expanded[3] > initial[3]);
        }
    });
}
