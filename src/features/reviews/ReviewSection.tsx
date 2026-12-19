import { useLanguage } from "../../i18n/useLanguage";
import { Icon } from "../../components/ui/Icons";
import type { Review } from "./Review";
import ReviewList from "./ReviewList";

type Props = {
    reviews: Review[] | null;
    error: string;
    token: string;
    onRetry: () => void;
    onWrite: () => void;
    onEdit: (review: Review) => void;
    onDeleted: (id: number) => void;
};

export default function ReviewSection({
    reviews,
    error,
    token,
    onRetry,
    onWrite,
    onEdit,
    onDeleted,
}: Props) {
    const { t } = useLanguage();
    return (
        <section className="traveler-reviews" aria-label={t("travelerReviews")}>
            <div className="detail-section-heading">
                <h2>{t("travelerReviews")} {reviews && <span>{reviews.length}</span>}</h2>
                <button className="primary" type="button" onClick={onWrite}>
                    <Icon name="edit" size={15} />
                    {t("writeReview")}
                </button>
            </div>
            {error ? (
                <div className="review-empty" role="alert">
                    {t("loadReviewsError")}{" "}
                    <button type="button" onClick={onRetry}>
                        {t("retry")}
                    </button>
                </div>
            ) : reviews === null ? (
                <p role="status">{t("loadingReviews")}</p>
            ) : (
                <ReviewList
                    reviews={reviews}
                    token={token}
                    onEdit={id => {
                        const row = reviews.find(item => item.id === id && item.is_mine);
                        if (row) onEdit(row);
                    }}
                    onDeleted={onDeleted}
                />
            )}
        </section>
    );
}
