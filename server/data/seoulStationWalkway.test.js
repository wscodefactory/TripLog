import assert from "node:assert/strict";
import test from "node:test";
import { buildWalkingGraph } from "../utils/walking/buildWalkingGraph.js";
import { findShortestPath } from "../utils/walking/findShortestPath.js";
import { snapWalkingEndpoints } from "../utils/walking/snapWalkingEndpoints.js";
import { withStationApproach } from "./seoulStationWalkway.js";

const sidewalk = {
    id: 1498257489, nodes: ["sidewalk", 13721232773],
    geometry: [{ lat: 37.5577, lon: 126.9727 }, { lat: 37.5576067, lon: 126.9726888 }],
};
const steps = {
    id: 331947404, nodes: [3390511996, "landing"],
    geometry: [{ lat: 37.5547975, lon: 126.9719247 }, { lat: 37.5547, lon: 126.9718 }],
};
const plaza = { id: 782906487, version: 7, nodes: [7311229163] };

test("서울역교차로와 역사 계단 사이를 양방향으로 연결하고 개략선에 목적지를 붙이지 않는다", () => {
    const ways = [sidewalk, steps];
    assert.equal(findShortestPath(buildWalkingGraph(ways).graph, "sidewalk", "landing"), null);
    const { graph, coordinates } = buildWalkingGraph(withStationApproach([...ways, plaza]));
    const forward = findShortestPath(graph, "sidewalk", "landing");
    const backward = findShortestPath(graph, "landing", "sidewalk");
    assert.deepEqual(forward.path, backward.path.toReversed());
    const interior = forward.path.slice(2, -2);
    assert.ok(interior.length > 0);
    assert.ok(interior.every(id => graph[id].every(edge => edge.approximate)));
    assert.deepEqual(snapWalkingEndpoints(graph, coordinates, [{ ...coordinates[interior[4]], radius: 1 }]), [[]]);
});

test("광장 경계가 바뀌거나 접속 보도가 누락 혹은 이동하면 개략선을 추가하지 않는다", () => {
    const moved = { ...sidewalk, geometry: [sidewalk.geometry[0], { lat: 37.558, lon: 126.973 }] };
    for (const ways of [[steps, plaza], [moved, steps, plaza], [sidewalk, steps, { ...plaza, version: 8 }]]) {
        assert.equal(withStationApproach(ways).some(way => way.approximate), false);
    }
});
