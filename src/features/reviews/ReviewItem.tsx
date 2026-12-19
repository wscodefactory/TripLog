import { useEffect, useRef, useState } from "react";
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
                        {Array.from(review.author_nickname?.trim() ?? "")[0] || <Icon name="user" size={17} />}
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
                <ReviewText key={JSON.stringify([language, content])} content={content} />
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

function ReviewText({ content }: { content: string }) {
    const { language, t } = useLanguage();
    const [translation, setTranslation] = useState("");
    const [original, setOriginal] = useState(true);
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);
    const request = useRef<AbortController | null>(null);

    useEffect(() => () => request.current?.abort(), []);

    async function toggleTranslation() {
        if (translation) {
            setOriginal(value => !value);
            return;
        }
        const controller = new AbortController();
        request.current = controller;
        setLoading(true);
        setFailed(false);
        try {
            const parts: string[] = [];
            // 여행 번역기 API의 1,000자 제한에 맞춰 긴 리뷰도 처리해요.
            const chunks = content.length <= 1000 ? [content] : content.match(/[\s\S]{1,500}/gu) ?? [];
            for (const text of chunks) {
                if (!text.trim()) continue;
                const response = await fetch("/api/translate", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ text, target: language }),
                    signal: controller.signal,
                });
                if (!response.ok) throw new Error();
                const result = await response.json();
                if (!result.translation?.trim()) throw new Error();
                parts.push(result.translation);
            }
            setTranslation(parts.join(" "));
            setOriginal(false);
        } catch {
            if (!controller.signal.aborted) setFailed(true);
        } finally {
            setLoading(false);
        }
    }

    return (
        <>
            <p className="review-text" aria-live="polite">{original ? content : translation}</p>
            <div className="review-actions">
                <button type="button" disabled={loading} onClick={toggleTranslation}>
                    <Icon name="translate" size={14} />
                    {t(loading ? "translatorLoading" : original ? "translatorSubmit" : "showOriginal")}
                </button>
                {failed && <small role="alert">{t("translatorFailed")}</small>}
            </div>
        </>
    );
}
