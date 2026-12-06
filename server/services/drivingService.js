const endpoint = "https://apis-navi.kakaomobility.com/v1/directions";

export async function getDrivingRoutes(start, end, priority = "DISTANCE") {
    const key = process.env.KAKAO_REST_API_KEY?.trim();

    if (!key) {
        throw new Error("카카오 REST API 키를 확인해 주세요.");
    }

    // 기존에는 DISTANCE와 TIME만 조회했어요.
    if (!["DISTANCE", "TIME", "RECOMMEND"].includes(priority)) {
        throw new Error("차량 경로 탐색 기준을 확인해 주세요.");
    }

    const url = new URL(endpoint);
    url.search = new URLSearchParams({
    
        origin: `${start.longitude},${start.latitude}`,
        destination: `${end.longitude},${end.latitude}`,
        priority,
        alternatives: "true",
        summary: "false",
    }).toString();

    const response = await fetch(url, {
        headers: {
            Authorization: `KakaoAK ${key}`,
            "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(20000),
    });

    if (!response.ok) {
        throw new Error(`차량 경로 조회 실패 (HTTP ${response.status})`);
    }

    const data = await response.json();

    if (!Array.isArray(data.routes)) {
        throw new Error("차량 경로 응답을 확인해 주세요.");
    }

    const routes = data.routes.filter((route) => route.result_code === 0);

    if (routes.length === 0 && data.routes.length > 0) {
        throw new Error(data.routes[0].result_msg || "차량 경로를 찾지 못했어요.");
    }

    return routes;
}

function getRoadKey(route) {
    const points = [];
    for (const section of route.sections ?? []) {
        for (const road of section.roads ?? []) {
            const vertices = road.vertexes ?? [];
            for (let i = 0; i + 1 < vertices.length; i += 2) {
                const point = `${vertices[i]},${vertices[i + 1]}`;
                if (point !== points.at(-1)) points.push(point);
            }
        }
    }
    return points.length ? points.join(";") : `summary:${route.summary.distance},${route.summary.duration}`;
}

export async function getDrivingCandidates(start, end) {
    const priorities = ["RECOMMEND", "DISTANCE", "TIME"];
    const results = await Promise.allSettled(
        priorities.map(priority => getDrivingRoutes(start, end, priority))
    );
    const unique = new Map();
    for (const result of results) {
        if (result.status !== "fulfilled") continue;
        for (const route of result.value) {
            const key = getRoadKey(route);
            if (!unique.has(key)) unique.set(key, route);
        }
    }

    const routes = [...unique.values()];
    if (!routes.length) {
        const failure = results.find(result => result.status === "rejected");
        if (failure) throw failure.reason;
        return [];
    }

    const byDistance = (a, b) => a.summary.distance - b.summary.distance;
    const byTime = (a, b) => a.summary.duration - b.summary.duration;
    const shortest = [...routes].sort((a, b) => byDistance(a, b) || byTime(a, b))[0];
    const fastest = [...routes].sort((a, b) => byTime(a, b) || byDistance(a, b))[0];

    // 세 개로 줄이기 전에 최단거리와 최소시간 후보를 먼저 확보해요.
    const candidates = [...new Set([routes[0], shortest, fastest, ...routes])].slice(0, 3);
    return candidates.map(route => ({
        ...route,
        isShortest: route === shortest,
        isFastest: route === fastest,
    }));
}
