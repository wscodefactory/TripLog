import { distanceMeters } from "../utils/distanceMeters.js";

const plazaId = 782906487;
const northGate = 7311229163;

// 서울시 현장 확인(2026-11-30): 북측 지상 횡단보도 및 중앙 보행섬 개통.
// https://mediahub.seoul.go.kr/archives/2020183
// 접근 보도: 서울시 도보 네트워크 링크 149687. 횡단보도 도색선은 실측 좌표가 없어
// 양쪽 보행 공간을 잇는 개략 구간으로 표시한다. 광장 내부 안내선은 OSM 광장 v7 안에 있다.
// https://data.seoul.go.kr/dataList/OA-21208/S/1/datasetView.do
const approach = [
    [37.5575872, 126.9726252], [37.5575414, 126.9724757],
    [37.5569115, 126.9718402], // 광장 북쪽, 서울역파출소 옆
    [37.55662, 126.97183], [37.55625, 126.971865], [37.55598, 126.971965],
    [37.55575, 126.97196], [37.55545, 126.971875], [37.55514, 126.971895],
];

export function stationPlazaQuery(south, west, north, east) {
    if (north < 37.55479 || south > 37.55761 || east < 126.9717 || west > 126.97269) return "";
    return `way(${plazaId})["area"="yes"]["highway"="pedestrian"]["access"!~"^(no|private|customers|permit|destination)$"]["foot"!~"^(no|private|customers|permit|destination)$"];out meta geom;`;
}

function anchor(ways, wayId, nodeId, lat, lon) {
    const way = ways.find(way => way.id === wayId);
    const index = way?.nodes?.indexOf(nodeId) ?? -1;
    const position = way?.geometry?.[index];
    return position && distanceMeters(position, { lat, lon }) < 3 ? position : null;
}

export function withStationApproach(elements) {
    const plaza = elements.find(way => way.id === plazaId);
    if (!plaza) return elements;
    const ways = elements.filter(way => way !== plaza);
    // 개통 후 대조한 광장 경계와 양쪽 보행로가 유효할 때만 연결한다.
    if (plaza.version !== 7 || !plaza.nodes?.includes(northGate)) return ways;
    const north = anchor(ways, 1498257489, 13721232773, 37.5576067, 126.9726888);
    const south = anchor(ways, 331947404, 3390511996, 37.5547975, 126.9719247);
    if (!north || !south) return ways;
    return [...ways, {
        approximate: true,
        nodes: [13721232773, ...approach.map((_, i) => `seoul-station-plaza-${i}`), 3390511996],
        geometry: [north, ...approach.map(([lat, lon]) => ({ lat, lon })), south],
    }];
}
