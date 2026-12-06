const endpoint = "https://dapi.kakao.com/v2/routing/publictraffic";

export async function getTransitRoutes(start, end) {
    const key = process.env.KAKAO_REST_API_KEY?.trim();

    if (!key) {
        throw new Error("카카오 REST API 키를 확인해주세요.");
    }


    const url = new URL(endpoint);
    url.search = new URLSearchParams({
        start_x: String(start.longitude),
        start_y: String(start.latitude),
        end_x: String(end.longitude),
        end_y: String(end.latitude),
    }).toString();

    const response = await fetch(url, {
        headers: { Authorization: `KakaoAK ${key}` },
        signal: AbortSignal.timeout(20000),
    });

    if (!response.ok) {
        throw new Error(`대중교통 조회 실패 (HTTP ${response.status})`);
    }

    const data = await response.json();

    if (["NO_RESULTS", "STARTNODES_NULL", "ENDNODES_NULL", "EQUAL_POINTS"].includes(data.status)) {
        return [];
    }

    if (data.status !== "OK" || !Array.isArray(data.routes)) {
        throw new Error(`대중교통 경로를 조회하지 못했어요. (${data.status})`);
    }

    return data.routes;
}