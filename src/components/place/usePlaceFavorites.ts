import { useEffect, useMemo, useState } from "react";

export function usePlaceFavorites<T>(token: string, endpoint: string) {
    const [version, setVersion] = useState(0);
    // 같은 계정으로 다시 로그인하거나 목록을 갱신해도 새 요청으로 구분해요.
    const request = useMemo(() => ({ token, endpoint, version }), [token, endpoint, version]);
    const [result, setResult] = useState<{
        request: typeof request;
        favorites: T[] | null;
        error: string;
    } | null>(null);

    useEffect(() => {
        if (!request.token) return;
        const controller = new AbortController();

        async function loadFavorites() {
            try {
                const response = await fetch(request.endpoint, {
                    headers: { Authorization: `Bearer ${request.token}` },
                    signal: controller.signal,
                });
                if (!response.ok) throw new Error("즐겨찾기를 불러오지 못했어요.");
                const favorites: T[] = await response.json();
                if (!controller.signal.aborted) setResult({ request, favorites, error: "" });
            } catch {
                if (!controller.signal.aborted) {
                    setResult({ request, favorites: null, error: "즐겨찾기를 불러오지 못했어요." });
                }
            }
        }

        void loadFavorites();
        return () => controller.abort();
    }, [request]);

    const current = result?.request === request ? result : null;
    return {
        favorites: current?.favorites ?? null,
        favoritesError: current?.error ?? "",
        refreshFavorites: () => setVersion(value => value + 1),
        updateFavorites: (change: (rows: T[]) => T[]) => {
            setResult(previous => previous?.request === request && previous.favorites
                ? { ...previous, favorites: change(previous.favorites) }
                : previous);
        },
    };
}
