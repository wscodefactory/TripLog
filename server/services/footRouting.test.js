import assert from "node:assert/strict";
import test from "node:test";
import { readFootRoutes } from "./footRouting.js";
import { walkingArea } from "../utils/walking/walkingArea.js";
import { lookupWalkways } from "../controllers/walkingController.js";

const start = { lat: 37.55, lon: 126.97 };
const end = { lat: 37.27, lon: 127 };
const direct = [[126.97, 37.55], [126.97, 37.4], [127, 37.27]];
const line = coordinates => ({ geometry: { type: "LineString", coordinates } });
const data = { code: "Ok", routes: [line([direct[0], [127.08, 37.4], direct[2]]), line(direct)] };

test("장거리 도보는 보행 서버에서 전체 선형을 받아 거리를 계산하고 짧은 경로부터 표시한다", async t => {
    const requests = [];
    t.mock.method(globalThis, "fetch", async url => {
        requests.push(url);
        return Response.json(data);
    });
    const body = {
        start: { latitude: 37.550001, longitude: 126.97, name: "private" },
        end: { latitude: 37.27, longitude: 127 },
    };
    const result = await lookupWalkways({ body }, { json: data => data });
    assert.equal(requests.length, 1);
    assert.match(requests[0], /route\/v1\/foot\/126.9700,37.5500;127.0000,37.2700\?/);
    assert.ok(!requests[0].includes("private"));
    assert.equal(result.provider, "osrm-foot");
    assert.deepEqual(result.route.points[1], { lat: 37.4, lon: 126.97 });
    assert.ok(result.route.distance > 31000 && result.route.distance < result.alternatives[0].distance);
});

test("잘못된 응답이나 출발지에서 지나치게 먼 보행로를 연결하지 않는다", () => {
    for (const points of [[], [[126.97, 37.55]], [direct[0], [127, 91]], [[126.97, 37.57], direct[2]]]) {
        assert.equal(readFootRoutes({ code: "Ok", routes: [line(points)] }, start, end), null);
    }
    assert.equal(readFootRoutes({ code: "NoRoute" }, start, end), null);
});

test("장거리 대체 조회 영역은 이동 방향에 맞추고 재조회 때 양쪽으로 넓힌다", () => {
    const a = { latitude: 37.55, longitude: 126.97 };
    const b = { latitude: 37.49, longitude: 127.05 };
    const width = expanded => {
        const area = walkingArea(a, b, [], expanded);
        assert.ok(area.filter.startsWith('poly:"'));
        const [y,x,,,,,v,u] = area.filter.split('"')[1].split(" ").map(Number);
        return Math.hypot((y-v)*111195, (x-u)*88000);
    };
    assert.ok(width(false) > 1150 && width(false) < 1250);
    assert.ok(width(true) > 2 * width(false));
});
