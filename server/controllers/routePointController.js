import { mergeRoutePoints } from "../../shared/routePoints.js";

// 지도 SDK가 없어도 도로명·지번과 장소를 같이 검색해요.
export async function searchRoutePoints(req, res) {
    const query = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (!query || query.length > 100) return res.status(400).json({ code: "INVALID_QUERY" });

    const key = process.env.KAKAO_REST_API_KEY?.trim();
    if (!key) return res.status(503).json({ code: "SEARCH_UNAVAILABLE" });

    async function search(type) {
        const url = new URL("https://dapi.kakao.com/v2/local/search/" + type + ".json");
        url.searchParams.set("query", query);
        const response = await fetch(url, {
            headers: { Authorization: `KakaoAK ${key}` },
            signal: AbortSignal.timeout(5000),
        });
        if (!response.ok) {
            await response.body?.cancel();
            throw new Error();
        }
        const { documents } = await response.json();
        if (!Array.isArray(documents)) throw new Error();
        return documents;
    }

    const [places, addresses] = await Promise.allSettled([search("keyword"), search("address")]);
    const matches = mergeRoutePoints(
        places.status === "fulfilled" ? places.value : [],
        addresses.status === "fulfilled" ? addresses.value : [],
    );
    if (!matches.length && (places.status === "rejected" || addresses.status === "rejected")) {
        return res.status(502).json({ code: "SEARCH_UNAVAILABLE" });
    }
    return res.json(matches);
}
