function coordinates(item) {
    if (![item?.x, item?.y].every(value =>
        typeof value === "number" || (typeof value === "string" && value.trim()))) return null;
    const latitude = Number(item.y);
    const longitude = Number(item.x);
    return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
}

// 지도 SDK와 서버 대체 검색에서 같은 주소 표기와 정렬을 사용해요.
export function mergeRoutePoints(places, addresses) {
    const exact = [];
    const regions = [];
    const seen = new Set();
    for (const item of addresses) {
        const coords = coordinates(item);
        if (!coords || !item.address_name || !item.address_type) continue;
        const road = item.road_address?.address_name || (item.address_type === "ROAD_ADDR" ? item.address_name : "");
        const lot = item.address?.address_name || (item.address_type === "REGION_ADDR" ? item.address_name : "");
        const name = road || lot || item.address_name;
        const id = "address:" + name + ":" + lot;
        if (seen.has(id)) continue;
        seen.add(id);
        const group = item.address_type.endsWith("_ADDR") ? exact : regions;
        group.push({
            id, ...coords, name, kind: "address", address: name,
            road, lot, building: item.road_address?.building_name || "",
        });
    }
    const results = [];
    for (const item of places) {
        const coords = coordinates(item);
        if (!coords || !item.place_name || !item.id || seen.has(item.id)) continue;
        seen.add(item.id);
        results.push({
            id: item.id, ...coords, name: item.place_name, kind: "place",
            address: item.road_address_name || item.address_name || "",
            road: item.road_address_name || "", lot: item.address_name || "", category: item.category_name,
        });
    }
    return [...exact, ...results, ...regions];
}
