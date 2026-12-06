import { useState } from "react";
import type { Attraction } from "./Attraction";

type AttractionDeleteButtonProps = {
    attraction: Attraction;
    token: string;
    onDeleted: (id: number) => void;
};

export default function AttractionDeleteButton({
    attraction,
    token,
    onDeleted,
}: AttractionDeleteButtonProps) {
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState("");

    async function handleDelete() {
        if (isDeleting) return;

        const confirmed = window.confirm(`관광지 ‘${attraction.name}’ 삭제할까요?`);
        if (!confirmed) return;

        setIsDeleting(true);
        setError("");

        try {
            const response = await fetch(`/api/places/${attraction.id}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message ?? "관광지를 삭제하지 못했어요.");
            }

            if (result.warning) window.alert(result.warning);
            onDeleted(result.id);
        } catch (err) {
            setError(err instanceof Error ? err.message : "서버에 연결하지 못했어요.");
        } finally {
            setIsDeleting(false);
        }
    }

        return (
            <>
                <button type="button" onClick={handleDelete} disabled={isDeleting}>
                    {isDeleting ? "삭제 중…" : "선택 장소 삭제"}
                </button>
                {error && <p role="alert">{error}</p>}
            </>
        );
}
