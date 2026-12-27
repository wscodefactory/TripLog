import type { CatalogPlace } from "./catalog";

const key = (p:CatalogPlace)=>p.kind+"/"+p.id;
const group = (p:CatalogPlace)=>p.kind+"/"+p.category;

// 방문 완료 > 즐겨찾기 > 최근 조회 순으로 반영하고, 하나의 관심사를 여러 번 세지 않아요.
export function recommend(places: CatalogPlace[], saved: Set<string>, visited: Set<string>, recent: Set<string>) {
    const regions = new Map<string, number>();
    const categories = new Map<string, number>();
    const weight = (k:string)=>visited.has(k) ? 4 : saved.has(k) ? 3 : recent.has(k) ? 1 : 0;
    for (const p of places) {
        const w=weight(key(p));
        if (!w) continue;
        if (p.region) regions.set(p.region,(regions.get(p.region) ?? 0)+w);
        if (p.category) categories.set(group(p),(categories.get(group(p)) ?? 0)+w);
    }
    const candidates=places.flatMap(place=>{
        if (weight(key(place))) return [];
        const region=regions.get(place.region ?? "") ?? 0;
        const category=categories.get(group(place)) ?? 0;
        if (!region && !category) return [];
        const score=region+category;
        return [{place,score,region:region ? place.region : null,category:category ? place.category : null}];
    });
    candidates.sort((a,b)=>b.score-a.score || (b.place.average_rating ?? 0)-(a.place.average_rating ?? 0)
        || b.place.review_count-a.place.review_count || key(a.place).localeCompare(key(b.place)));
    const result: typeof candidates=[];
    const counts=new Map<string,number>();
    for (const item of candidates) {
        const tag=group(item.place);
        if ((counts.get(tag) ?? 0)>=2) continue;
        counts.set(tag,(counts.get(tag) ?? 0)+1);
        result.push(item);
        if (result.length===4) break;
    }
    return [...result,...candidates.filter(item=>!result.includes(item))].slice(0,4);
}
