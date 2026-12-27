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

        const confirmed = window.confirm(`‘${attraction.name}’ 관광지를 휴지통으로 옮길까요? 나중에 복구할 수 있어요.`);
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
                {isDeleting ? "삭제 중…" : "휴지통으로 이동"}
            </button>
            {error && <p role="alert">{error}</p>}
        </>
    );
}
