import { useEffect, useState } from "react";
import type { Review } from "./Review";

export function usePlaceReviews(reviewsUrl: string, token: string) {
    const [reviews, setReviews] = useState<Review[] | null>(null);
    const [error, setError] = useState("");
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        async function load() {
            setError("");
            setReviews(null);
            try {
                const response = await fetch(reviewsUrl, {
                    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
                    signal: controller.signal,
                });
                if (!response.ok) throw new Error();
                const rows: Review[] = await response.json();
                if (!controller.signal.aborted) setReviews(rows);
            } catch {
                if (!controller.signal.aborted) setError("리뷰를 불러오지 못했어요.");
            }
        }
        void load();
        return () => controller.abort();
    }, [reviewsUrl, token, revision]);

    function save(saved: Review) {
        setReviews(current => {
            if (!current) return current;
            return current.some(row => row.id === saved.id)
                ? current.map(row => row.id === saved.id ? saved : row)
                : [saved, ...current];
        });
        setRevision(n => n + 1);
    }

    function remove(id: number) {
        setReviews(current => current?.filter(row => row.id !== id) ?? null);
    }

    return { reviews, error, save, remove, retry: () => setRevision(n => n + 1) };
}
