import assert from "node:assert/strict";
import test from "node:test";
import { buildWalkingGraph } from "./buildWalkingGraph.js";
import { findWalkingConnection } from "./findWalkingConnection.js";
import { findWalkingAlternative } from "./findWalkingAlternative.js";

// 서울 부근 평면에 미터 단위로 테스트 보행로를 배치해요.
function point(x, y) {
    return { lat: 37.5 + y / 111195, lon: 127 + x / (111195 * Math.cos(37.5 * Math.PI / 180)) };
}

function way(nodes, positions, tags = {}) {
    return { nodes, geometry: positions.map(([x, y]) => point(x, y)), tags };
}

function lookup(ways, from, to) {
    const { graph, coordinates } = buildWalkingGraph(ways);
    const endpoint = ([x, y]) => {
        const { lat, lon } = point(x, y);
        return { latitude: lat, longitude: lon };
    };
    const result = findWalkingConnection(graph, coordinates, endpoint(from), endpoint(to));
    return { ...result, graph, coordinates };
}

const longRoad = way([1, 2], [[0, 0], [500, 0]]);

test("긴 선분 안에서 출발·도착하면 두 투영점 사이의 거리만 계산한다", () => {
    for (const [from, to] of [[100, 320], [320, 100]]) {
        const result = lookup([longRoad], [from, 10], [to, 20]);
        assert.equal(result.route.path.length, 2);
        assert.ok(Math.abs(result.route.distance - 220) < 0.1);
        assert.deepEqual(result.nearbyAccess, { startMeters: 10, endMeters: 20 });
        assert.deepEqual(result.route.path.map(id => result.coordinates[id].lat), [37.5, 37.5]);
        assert.equal(findWalkingAlternative(result.graph, result.route), null);
    }
});

test("원래 끝점과 같은 출발점은 재사용하고 같은 지점의 거리는 0이다", () => {
    assert.equal(lookup([longRoad], [0, 0], [200, 0]).startId, "1");
    const same = lookup([longRoad], [200, 0], [200, 0]);
    assert.equal(same.startId, same.endId);
    assert.equal(same.route.distance, 0);
    assert.equal(lookup([longRoad], [250, 151], [500, 0]).startId, null);
});

test("정방향과 역방향 보행 일방통행을 선분 안에서도 지킨다", () => {
    for (const [direction, from, to] of [["yes", 100, 300], ["-1", 300, 100]]) {
        const oneWay = { ...longRoad, tags: { "oneway:foot": direction } };
        assert.ok(lookup([oneWay], [from, 0], [to, 0]).route);
        assert.equal(lookup([oneWay], [to, 0], [from, 0]).route, null);
    }
});

test("더 가까운 고립된 길이 여덟 개를 넘어도 연결되는 길을 찾는다", () => {
    const deadEnds = Array.from({ length: 10 }, (_, i) =>
        way([100 + i * 2, 101 + i * 2], [[-5, i + 1], [5, i + 1]]));
    const connected = way([1, 2], [[-200, 30], [600, 30]]);
    const result = lookup([...deadEnds, connected], [0, 0], [400, 30]);
    assert.deepEqual(result.nearbyAccess, { startMeters: 30, endMeters: 0 });
    assert.ok(Math.abs(result.route.distance - 400) < 0.1);
});

test("지도에서 선이 교차해도 공통 노드가 없으면 두 길을 연결하지 않는다", () => {
    const cross = way([3, 4], [[250, -300], [250, 300]]);
    assert.equal(lookup([longRoad, cross], [10, 0], [250, 260]).route, null);
});

test("대체 경로도 같은 투영점에서 출발하고 도착한다", () => {
    const road = way([1, 2, 3, 4], [[0, 0], [50, 0], [450, 0], [500, 0]]);
    const detour = way([2, 5, 3], [[50, 0], [250, 100], [450, 0]]);
    const result = lookup([road, detour], [20, 0], [480, 0]);
    const alternative = findWalkingAlternative(result.graph, result.route);
    assert.equal(alternative.path[0], result.startId);
    assert.equal(alternative.path.at(-1), result.endId);
    assert.ok(alternative.path.includes("5"));
    assert.ok(alternative.distance > result.route.distance);
});

test("시설 대표 좌표와 연결된 출입구를 접근 거리까지 더해 비교한다", () => {
    const { graph, coordinates } = buildWalkingGraph([longRoad]);
    function target(x, y, fields = {}) {
        const { lat, lon } = point(x, y);
        return { latitude: lat, longitude: lon, ...fields };
    }
    const entrance = (x, y, fields) => target(x, y, { walkingEntrance: true, ...fields });
    const closer = entrance(300, 5);
    const result = findWalkingConnection(graph, coordinates, target(0, 0), target(500, 0), [
        entrance(100, 51), entrance(200, 0, { osmNodeId: "404" }), entrance(280, 40), closer,
    ]);
    assert.equal(result.entrance, closer);
    assert.ok(Math.abs(result.route.distance - 300) < 0.1);
    assert.equal(result.nearbyAccess.endMeters, 5);
});

test("건물 출입구가 실제 경로 노드에 있으면 그 노드에서 안내를 끝낸다", () => {
    const { graph, coordinates } = buildWalkingGraph([longRoad]);
    const start = { latitude: coordinates[1].lat, longitude: coordinates[1].lon };
    const entrance = { latitude: coordinates[2].lat, longitude: coordinates[2].lon, osmNodeId: "2", walkingEntrance: true };
    const result = findWalkingConnection(graph, coordinates, start, { ...entrance, walkingEntrance: false, osmNodeId: undefined, latitude: entrance.latitude + 0.001 }, [entrance]);
    assert.equal(result.entrance, entrance);
    assert.equal(result.route.path.at(-1), "2");
});
