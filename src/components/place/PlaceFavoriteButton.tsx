import { useState } from "react";

type PlaceFavoriteButtonProps = {
    // attractionId: number;
    endpoint: string;
    token: string;
    isFavorite: boolean;
    onChanged: () => void;
};

export default function PlaceFavoriteButton({
    // attractionId,
    endpoint,
    token,
    isFavorite,
    onChanged,
}: PlaceFavoriteButtonProps) {
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");

    async function handleClick() {
        if (isSaving) return;

        setIsSaving(true);
        setError("");

        try {
            // const response = await fetch(`/api/places/${attractionId}/favorites`, {
            const response = await fetch(endpoint, {
                method: isFavorite ? "DELETE" : "POST",
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!response.ok) {
                const result = await response.json();
                throw new Error(result.message ?? "즐겨찾기를 변경하지 못했어요.");
            }

            onChanged();
        } catch (err) {
            setError(err instanceof Error ? err.message : "즐겨찾기를 변경하지 못했어요.");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <>
            <button type="button" onClick={handleClick} disabled={isSaving}>
                {isSaving ? "처리 중…" : isFavorite ? "즐겨찾기 해제" : "즐겨찾기 저장"}
            </button>
            {error && <p role="alert">{error}</p>}
        </>
    );
}
