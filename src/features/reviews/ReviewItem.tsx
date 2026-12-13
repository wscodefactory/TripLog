import { useLanguage } from "../../i18n/useLanguage";
import type { Review } from "./Review";
import ReviewDeleteButton from "./ReviewDeleteButton";
import ReviewStars from "./ReviewStars";
import { Icon } from "../../components/ui/Icons";

type Props = {
    review: Review;
    token?: string;
    onEdit: (id: number) => void;
    onDeleted: (id: number) => void;
};

export default function ReviewItem({ review, token, onEdit, onDeleted }: Props) {
    const { language, t } = useLanguage();
    // const { id, attraction_id, rating, content, created_at, updated_at, is_mine } = review;
    const { id, rating, content, created_at, updated_at, is_mine } = review;

    const reviewsUrl =
        "restaurant_id" in review
            ? `/api/restaurants/${review.restaurant_id}/reviews`
            : `/api/places/${review.attraction_id}/reviews`;

    const own = Boolean(token && is_mine);
    return (
        <li className="traveler-review">
            <article>
                <header className="review-byline">
                    <span className="review-avatar">
                        <Icon name="user" size={17} />
                    </span>
                    <div>
                        <strong>
                            {review.author_nickname || t("traveler")}
                            {own && (
                                <>
                                    {" "}
                                    <small>{t("myReview")}</small>
                                </>
                            )}
                        </strong>
                        <div className="review-date">
                            <time dateTime={created_at}>
                                {new Date(created_at).toLocaleDateString(language, {
                                    timeZone: "Asia/Seoul",
                                })}
                            </time>
                            {updated_at && Date.parse(updated_at) > Date.parse(created_at) && (
                                <> · {t("edited")}</>
                            )}
                        </div>
                    </div>
                    <ReviewStars rating={rating} />
                </header>
                <p className="review-text">{content}</p>
                {own && token && (
                    <div className="review-actions">
                        <button type="button" onClick={() => onEdit(id)}>
                            <Icon name="edit" size={14} />
                            {t("edit")}
                        </button>
                        {/* <ReviewDeleteButton attractionId={attraction_id} reviewId={id} token={token} onDeleted={onDeleted}/> */}
                        <ReviewDeleteButton
                            reviewsUrl={reviewsUrl}
                            reviewId={id}
                            token={token}
                            onDeleted={onDeleted}
                        />
                    </div>
                )}
            </article>
        </li>
    );
}
