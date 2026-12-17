export type RouteMatch = {
    id: string;
    kind: "address" | "place";
    name: string;
    address: string;
    road: string;
    lot: string;
    building?: string;
    category?: string;
    latitude: number;
    longitude: number;
};
export function mergeRoutePoints(places: unknown[], addresses: unknown[]): RouteMatch[];
