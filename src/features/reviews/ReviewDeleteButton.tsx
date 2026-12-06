import { detailMessage } from "../../i18n/detailMessages";
import { useLanguage } from "../../i18n/LanguageProvider";
import { useState } from "react";

type ReviewDeleteButtonProps = {
    // attractionId: number;
    reviewsUrl: string;
    reviewId: number;
    token: string;
    onDeleted: (id: number) => void;
};

export default function ReviewDeleteButton({
    // attractionId,
    reviewsUrl,
    reviewId,
    token,
    onDeleted
}: ReviewDeleteButtonProps) {
    const { language, t } = useLanguage();
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState("");

    async function handleDelete() {
        if (isDeleting) return;
        if (!window.confirm(t("confirmDeleteReview"))) return;

        setIsDeleting(true);
        setError("");

        try {
            // const response = await fetch(`/api/places/${attractionId}/reviews/${reviewId}`, {
            const response = await fetch(`${reviewsUrl}/${reviewId}`, {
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
                {t(isDeleting ? "deleting" : "delete")}
            </button>
            {error && <p role="alert">{detailMessage(error, language)}</p>}
        </>
    );
}
