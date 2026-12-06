import { useState } from "react";

type ReviewDeleteButtonProps = {
    attractionId: number;
    reviewId: number;
    token: string;
    onDeleted: (id: number) => void;
};

export default function ReviewDeleteButton({
    attractionId,
    reviewId,
    token,
    onDeleted
}: ReviewDeleteButtonProps) {
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState("");

    async function handleDelete() {
        if (isDeleting) return;
        if (!window.confirm("이 리뷰를 삭제할까요?")) return;

        setIsDeleting(true);
        setError("");

        try {
            const response = await fetch(`/api/places/${attractionId}/reviews/${reviewId}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message ?? "리뷰를 삭제하지 못했어요.");
            }

            onDeleted(result.id);
        } catch (err) {
            setError(err instanceof Error ? err.message : "리뷰를 삭제하지 못했어요.");
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <>
            <button type="button" onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? "삭제 중…" : "삭제"}
            </button>
            {error && <p role="alert">{error}</p>}
        </>
    );
}