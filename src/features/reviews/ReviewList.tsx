import { useLanguage } from "../../i18n/useLanguage";
import { useState } from "react";
import type { Review } from "./Review";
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
    const [highestFirst, setHighestFirst] = useState(false);
    const [mineOnly, setMineOnly] = useState(false);
    const filtered = token && mineOnly ? reviews.filter(row => row.is_mine) : reviews;
    const visible = highestFirst ? [...filtered].sort((a, b) => b.rating - a.rating) : filtered;

    if (!reviews.length)
        return (
            <div className="review-empty">
                <Icon name="edit" size={26} />
                <p>{t("firstReview")}</p>
            </div>
        );
    return (
        <>
            <div className="review-filters">
                <ReviewFilters
                    highestFirst={highestFirst}
                    mineOnly={mineOnly}
                    isLoggedIn={Boolean(token)}
                    onHighestFirstChange={setHighestFirst}
                    onMineOnlyChange={setMineOnly}
                />
            </div>
            {visible.length ? (
                <ul className="traveler-review-list">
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
                <p className="review-empty">{t("noOwnReviews")}</p>
            )}
        </>
    );
}
