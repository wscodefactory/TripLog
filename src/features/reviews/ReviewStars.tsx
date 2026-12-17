import { useLanguage } from "../../i18n/useLanguage";
import { Icon } from "../../components/ui/Icons";

import { scores } from "./Review";

export default function ReviewStars({ rating, size = 15 }: { rating: number; size?: number }) {
    const { t } = useLanguage();
    return (
        <span className="review-stars" role="img" aria-label={t("ratingOfFive", { rating })}>
            {scores.map(score => (
                <span className="review-star" key={score}>
                    <Icon name="star" size={size} />
                    <span
                        className="review-star-fill"
                        style={{ width: `${Math.max(0, Math.min(1, rating - score + 1)) * 100}%` }}
                    >
                        <Icon name="star" size={size} />
                    </span>
                </span>
            ))}
        </span>
    );
}
