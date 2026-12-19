import { useLanguage } from "../../i18n/useLanguage";
import { useState } from "react";
import { scores, type Review } from "./Review";
import ReviewStars from "./ReviewStars";
import ReviewItem from "./ReviewItem";
import ReviewFilters from "./ReviewFilters";
import { Icon } from "../../components/ui/Icons";

type Props = {
    reviews: Review[];
    token?: string;
    onEdit: (id: number) => void;
    onDeleted: (id: number) => void;
};

export default function ReviewList({ reviews, token, onEdit, onDeleted }: Props) {
    const { t } = useLanguage();
    const [order, setOrder] = useState("latest");
    const [selected, setSelected] = useState<number | null>(null);
    const [mineOnly, setMineOnly] = useState(false);

    if (!reviews.length)
        return (
            <div className="review-empty">
                <Icon name="edit" size={26} />
                <p>{t("firstReview")}</p>
            </div>
        );
    const counts = [0, 0, 0, 0, 0, 0];
    let sum = 0;
    for (const review of reviews) {
        counts[review.rating]++;
        sum += review.rating;
    }
    const mean = (sum / reviews.length).toFixed(1);
    const rating = selected && counts[selected] ? selected : null;
    const visible = reviews.filter(row =>
        (!rating || row.rating === rating) && (!token || !mineOnly || row.is_mine)
    );
    if (order === "highest") visible.sort((a, b) => b.rating - a.rating);
    if (order === "lowest") visible.sort((a, b) => a.rating - b.rating);

    return (
        <>
            <div className="review-summary">
                <div className="review-score">
                    <strong>{mean}<small> / 5</small></strong>
                    <ReviewStars rating={Number(mean)} size={18} />
                    <span>{t("averageScore")}</span>
                </div>
                <div className="review-distribution" role="group" aria-label={t("filterByRating")}>
                    {scores.toReversed().map(score => (
                        <button
                            type="button"
                            key={score}
                            aria-label={t("ratingOfFive", { rating: score }) + ", " +
                                t(counts[score] === 1 ? "oneReview" : "manyReviews", { count: counts[score] })}
                            aria-pressed={rating === score}
                            disabled={!counts[score]}
                            onClick={() => setSelected(rating === score ? null : score)}
                        >
                            <span>{score} <Icon name="star" size={13} /></span>
                            <span className="review-bar">
                                <span style={{ width: `${counts[score] / reviews.length * 100}%` }} />
                            </span>
                            <span>{counts[score]}</span>
                        </button>
                    ))}
                </div>
            </div>
            <div className="review-filters">
                <div className="review-results" role="status">
                    {rating && (
                        <button type="button" onClick={() => setSelected(null)} aria-label={t("viewAll")}>
                            {rating} <Icon name="star" size={13} /> <Icon name="close" size={14} />
                        </button>
                    )}
                    {t(visible.length === 1 ? "oneReview" : "manyReviews", { count: visible.length })}
                </div>
                <ReviewFilters
                    order={order}
                    mineOnly={mineOnly}
                    isLoggedIn={Boolean(token)}
                    onOrderChange={setOrder}
                    onMineOnlyChange={setMineOnly}
                />
            </div>
            {visible.length ? (
                <ul className="traveler-review-list" key={`${order}-${rating}-${mineOnly}`}>
                    {visible.map(review => (
                        <ReviewItem
                            key={review.id}
                            review={review}
                            token={token}
                            onEdit={onEdit}
                            onDeleted={onDeleted}
                        />
                    ))}
                </ul>
            ) : (
                <div className="review-empty">
                    <p>{t(rating ? "noMatchingReviews" : "noOwnReviews")}</p>
                    <button type="button" onClick={() => { setSelected(null); setMineOnly(false); }}>
                        {t("viewAll")}
                    </button>
                </div>
            )}
        </>
    );
}
