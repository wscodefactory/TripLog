import { useEffect, useState } from "react";
import type { Attraction } from "../attractions/Attraction";
import type { Restaurant } from "../restaurants/Restaurant";

export type Kind = "attractions" | "restaurants";

type ReviewStats = {
    review_count: number;
    average_rating: number | null;
};
export type Place = Attraction & {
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
    const [collection, setCollection] = useState<Collection>({
        places: [],
        status: "loading"
    });
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        if (!enabled) return;

        const controller = new AbortController();
        const endpoint = kind === "attractions" ? "/api/places" : "/api/restaurants";
        const url = search ? `${endpoint}?${search}` : endpoint;

        async function load() {
            setCollection({ places: [], status: "loading" });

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
                    setCollection({ places, status: "ready" });
                }
            } catch {
                if (!controller.signal.aborted) {
                    setCollection({ places: [], status: "error" });
                }
            }
        }
        void load();
        return () => controller.abort();
    }, [kind, search, enabled, revision]);

    return { ...collection, retry: () => setRevision(value => value + 1) };
}

// export function catalogLink(kind = "", query = "", region = "") {
//     const params = new URLSearchParams();
//     if (kind) params.set("kind", kind);
//     if (query) params.set("q", query);
//     if (region) params.set("region", region);
//     return "#places" + (params.size ? "?" + params.toString() : "");
// }
export function catalogLink(kind = "", query = "", region = "", category = "") {
    const params = new URLSearchParams();

    if (kind) params.set("kind", kind);
    if (query) params.set("q", query);
    if (region) params.set("region", region);
    if (category) params.set("category", category);

    return "#places" + (params.size ? "?" + params.toString() : "");
}
