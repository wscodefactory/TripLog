import { useLanguage } from "../../i18n/useLanguage";
import { Icon } from "../../components/ui/Icons";
import type { Review } from "./Review";
import ReviewList from "./ReviewList";
import ReviewStars from "./ReviewStars";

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
    const mean = reviews?.length
        ? reviews.reduce((sum, row) => sum + row.rating, 0) / reviews.length
        : null;
    return (
        <section className="traveler-reviews" aria-label={t("travelerReviews")}>
            <div className="review-heading">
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
                <>
                    <div className="review-summary">
                        <div className="review-score">
                            <strong>{mean === null ? "—" : mean.toFixed(1)}</strong>
                            <small>/ 5.0</small>
                        </div>
                        <div>
                            <span aria-hidden={mean === null}>
                                <ReviewStars
                                    rating={mean === null ? 0 : Number(mean.toFixed(1))}
                                    size={19}
                                />
                            </span>
                            <p>{t(mean === null ? "awaitingRating" : "reviewSummary")}</p>
                        </div>
                    </div>
                    <ReviewList
                        reviews={reviews}
                        token={token}
                        onEdit={id => {
                            const row = reviews.find(item => item.id === id && item.is_mine);
                            if (row) onEdit(row);
                        }}
                        onDeleted={onDeleted}
                    />
                </>
            )}
        </section>
    );
}
