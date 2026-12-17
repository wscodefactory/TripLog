import { mergeRoutePoints, type RouteMatch } from "../../../shared/routePoints";

async function fromServer(query: string, signal: AbortSignal): Promise<RouteMatch[]> {
    const response = await fetch("/api/route-points?" + new URLSearchParams({ q: query }), { signal });
    if (!response.ok) throw new Error();
    return response.json();
}

export async function searchRoutePoints(query: string, signal: AbortSignal): Promise<RouteMatch[]> {
    const maps = typeof kakao === "undefined" ? undefined : kakao.maps;
    if (!maps) return fromServer(query, signal);

    // 지도 초기화 또는 한쪽 서비스가 지연되어도 다른 검색 결과를 사용할 수 있어요.
    const partial: { places?: unknown[]; addresses?: unknown[] } = {};
    try {
        return await new Promise<RouteMatch[]>((resolve, reject) => {
            const timer = window.setTimeout(fail, 4500);
            function cleanup() {
                window.clearTimeout(timer);
                signal.removeEventListener("abort", fail);
            }
            function fail() {
                cleanup();
                reject(new Error());
            }
            function collect(key: "places" | "addresses", rows: unknown[], status: kakao.maps.services.Status) {
                if (signal.aborted) return;
                if (status === maps!.services.Status.ERROR) return fail();
                partial[key] = rows ?? [];
                if (partial.places && partial.addresses) {
                    cleanup();
                    resolve(mergeRoutePoints(partial.places, partial.addresses));
                }
            }
            signal.addEventListener("abort", fail);
            maps.load(() => {
                if (signal.aborted) return;
                if (!maps.services?.Places || !maps.services.Geocoder) return fail();
                new maps.services.Places().keywordSearch(query, (items, status) => collect("places", items, status));
                new maps.services.Geocoder().addressSearch(query, (items, status) => collect("addresses", items, status));
            });
        });
    } catch {
        signal.throwIfAborted();
        try {
            return await fromServer(query, signal);
        } catch (error) {
            const available = mergeRoutePoints(partial.places ?? [], partial.addresses ?? []);
            if (available.length && !signal.aborted) return available;
            throw error;
        }
    }
}
