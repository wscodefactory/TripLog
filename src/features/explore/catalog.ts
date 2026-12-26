import type { CatalogTranslations } from "../../i18n/catalogText";
import { useEffect, useState } from "react";
import type { Attraction } from "../attractions/Attraction";
import type { Restaurant } from "../restaurants/Restaurant";

export type Kind = "attractions" | "restaurants";

type ReviewStats = {
    review_count: number;
    average_rating: number | null;
};
export type Place = Attraction & CatalogTranslations & {
    kind: Kind;
    business_hours?: Restaurant["business_hours"];
};
export type CatalogPlace = Place & ReviewStats;
export const labels = { attractions: "관광지", restaurants: "맛집" } as const;
export const placeKey = (place: Place) => `${place.kind}/${place.id}`;

type Collection = { places: CatalogPlace[]; status: "loading" | "ready" | "error" };

// export function useCollection(kind: Kind) {
//     const [collection, setCollection] = useState<Collection>({ places: [], status: "loading" });
//     const [revision, setRevision] = useState(0);

//     useEffect(() => {
//         const controller = new AbortController();
//         async function load() {
//             setCollection({ places: [], status: "loading" });
//             try {
//                 const response = await fetch(kind === "attractions" ? "/api/places" : "/api/restaurants", { signal: controller.signal });
//                 if (!response.ok) throw new Error();
//                 const rows: ((Attraction | Restaurant) & ReviewStats)[] = await response.json();
//                 const places = rows.map(row => ({ ...row, kind, category: "food_category" in row ? row.food_category : row.category }));
//                 if (!controller.signal.aborted) setCollection({ places, status: "ready" });
//             } catch {
//                 if (!controller.signal.aborted) setCollection({ places: [], status: "error" });
//             }
//         }
//         void load();
//         return () => controller.abort();
//     }, [kind, revision]);

//     return { ...collection, retry: () => setRevision(value => value + 1) };
// }
export function useCollection(kind: Kind, search = "", enabled = true) {
    const [collection, setCollection] = useState<Collection & { search: string }>({
        places: [],
        status: "loading",
        search,
    });
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        if (!enabled) return;

        const controller = new AbortController();
        const endpoint = kind === "attractions" ? "/api/places" : "/api/restaurants";
        const url = search ? `${endpoint}?${search}` : endpoint;

        async function load() {
            setCollection({ places: [], status: "loading", search });

            try {
                const response = await fetch(url, { signal: controller.signal });
                if (!response.ok) throw new Error();

                const rows: ((Attraction | Restaurant) & ReviewStats)[] = await response.json();

                const places = rows.map(row => ({
                    ...row,
                    kind,
                    category: "food_category" in row ? row.food_category : row.category
                }));

                if (!controller.signal.aborted) {
                    setCollection({ places, status: "ready", search });
                }
            } catch {
                if (!controller.signal.aborted) {
                    setCollection({ places: [], status: "error", search });
                }
            }
        }
        void load();
        return () => controller.abort();
    }, [kind, search, enabled, revision]);

    // 검색 조건을 바꾼 직후 이전 조건의 목록을 잠깐 보여 주지 않도록 해요.
    const current: Collection = collection.search === search ? collection : { places: [], status: "loading" };
    return { ...current, retry: () => setRevision(value => value + 1) };
}

// export function catalogLink(kind = "", query = "", region = "") {
//     const params = new URLSearchParams();
//     if (kind) params.set("kind", kind);
//     if (query) params.set("q", query);
//     if (region) params.set("region", region);
//     return "#places" + (params.size ? "?" + params.toString() : "");
// }
export type ListOptions = { sort?: string; saved?: boolean; page?: number; rated?: boolean; open?: boolean; photos?: boolean };

export function catalogLink(kind = "", query = "", region = "", category = "", options: ListOptions = {}) {
    const params = new URLSearchParams();

    if (kind) params.set("kind", kind);
    if (query) params.set("q", query);
    if (region) params.set("region", region);
    if (category) params.set("category", category);

    if (options.open && kind !== "attractions") params.set("open", "1");
    if (options.rated) params.set("rating", "4");
    if (options.photos) params.set("photos", "1");
    if (options.sort) params.set("sort", options.sort);
    if (options.page && options.page > 1) params.set("page", String(options.page));
    return (options.saved ? "#saved" : "#places") + (params.size ? "?" + params.toString() : "");
}
