import { regionNamesForFilter, shortRegionName } from "../../shared/regions.js";
import { supabase } from "../config/dbConnect.js";

export function withShortRegion(place) {
    return { ...place, region: shortRegionName(place.region) };
}

export async function searchCatalog(rpcName, { q = "", region = "", category = "" }) {
    const names = regionNamesForFilter(region);
    const query = supabase.rpc(rpcName, {
        p_query: q,
        p_region: names.length === 1 ? region : "",
        p_category: category,
    });
    // 기존 데이터에 짧은 이름과 정식 명칭이 섞여 있어도 한 번에 조회해요.
    const { data, error } = await (names.length > 1 ? query.in("region", names) : query);
    if (error) throw error;
    return data.map(withShortRegion);
}
