import { detailMessage } from "../../i18n/detailMessages";
import { useLanguage } from "../../i18n/useLanguage";
import { useId, useState, type FormEvent } from "react";
import { scores, type Review } from "./Review";
import type { Place } from "../explore/catalog";
import { filterOptionLabel } from "../../i18n/filterOptionLabels";
import { coverPhoto } from "../../utils/place/placePhoto";
import AdminLoginForm from "../auth/AdminLoginForm";
import { Icon } from "../../components/ui/Icons";

type Props = {
    place: Place;
    reviewsUrl: string;
    token: string;
    initialReview?: Review;
    onSaved: (review: Review) => void;
    onCancel: () => void;
};

const sentiments = [
    "ratingPrompt",
    "ratingPoor",
    "ratingFair",
    "ratingOkay",
    "ratingGood",
    "ratingGreat",
] as const;

export default function ReviewForm({
    place,
    reviewsUrl,
    token,
    initialReview,
    onSaved,
    onCancel,
}: Props) {
    const { language, t } = useLanguage();
    const id = useId();
    const [rating, setRating] = useState(initialReview?.rating ?? 0);
    const [hoverRating, setHoverRating] = useState(0);
    const [content, setContent] = useState(initialReview?.content ?? "");
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [login, setLogin] = useState(false);
    const [imageFailed, setImageFailed] = useState(false);
    const photo = coverPhoto(place);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;
        if (!content.trim()) {
            setMessage("리뷰 내용을 입력해 주세요.");
            return;
        }
        if (!token) {
            setLogin(true);
            return;
        }
        setMessage("");
        setIsSaving(true);
        try {
            const response = await fetch(
                initialReview ? `${reviewsUrl}/${initialReview.id}` : reviewsUrl,
                {
                    method: initialReview ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ rating, content: content.trim() }),
                }
            );
            const result = await response.json();
            if (!response.ok) throw new Error(result.message ?? "리뷰를 저장하지 못했어요.");
            onSaved(result);
        } catch (err) {
            setMessage(err instanceof Error ? err.message : "리뷰를 저장하지 못했어요.");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <div className="review-compose">
            <button className="review-back" disabled={isSaving} onClick={onCancel}>
                <Icon name="back" size={16} />
                {t("backToPlace")}
            </button>
            <div className="page-heading">
                <small className="kicker">{t("reviewKicker")}</small>
                <h1>{t(initialReview ? "editReviewHeading" : "newReviewHeading")}</h1>
                <p>{t("reviewIntro")}</p>
            </div>
            <div className="review-paper">
                <div className="review-place">
                    <span className="review-thumbnail">
                        {photo && !imageFailed ? (
                            <img src={photo} alt="" onError={() => setImageFailed(true)} />
                        ) : (
                            <Icon name={place.kind === "restaurants" ? "food" : "pin"} size={25} />
                        )}
                    </span>
                    <div>
                        <small>
                            {[
                                t(place.kind),
                                place.region && filterOptionLabel(place.region, language),
                            ]
                                .filter(Boolean)
                                .join(" · ")}
                        </small>
                        <h2>{place.name}</h2>
                        <p>{place.address}</p>
                    </div>
                    <Icon name="check" size={18} />
                </div>
                <form onSubmit={submit}>
                    <fieldset className="review-rating">
                        <legend>
                            {t("ratingQuestion")}
                            <b> *</b>
                        </legend>
                        <div className="review-rating-options" onPointerLeave={() => setHoverRating(0)}>
                            {scores.map(score => (
                                <label
                                    key={score}
                                    className={score <= (hoverRating || rating) ? "rated" : ""}
                                    onPointerEnter={event => {
                                        if (event.pointerType === "mouse") setHoverRating(score);
                                    }}
                                >
                                    <input
                                        type="radio"
                                        name={id + "-rating"}
                                        aria-label={t("ratingOfFive", { rating: score })}
                                        checked={score === rating}
                                        value={score}
                                        onChange={() => { setRating(score); setHoverRating(0); }}
                                        required
                                    />
                                    <Icon name="star" size={35} />
                                </label>
                            ))}
                        </div>
                        <span aria-live="polite">{t(sentiments[hoverRating || rating])}</span>
                    </fieldset>
                    <div className="review-story">
                        <label htmlFor={id + "-story"}>
                            {t("reviewText")}
                            <b> *</b>
                        </label>
                        <textarea
                            id={id + "-story"}
                            value={content}
                            onChange={e => setContent(e.target.value)}
                            required
                            rows={6}
                            placeholder={t("reviewPlaceholder")}
                        />
                        <small>
                            {t("characterCount", {
                                count: content.length.toLocaleString(language),
                            })}
                        </small>
                    </div>
                    {message && <p role="alert">{detailMessage(message, language)}</p>}
                    <div className="review-form-actions">
                        <button type="button" disabled={isSaving} onClick={onCancel}>
                            {t("cancel")}
                        </button>
                        <button type="submit" className="primary" disabled={isSaving}>
                            {t(
                                isSaving
                                    ? "saving"
                                    : !token
                                      ? "signInAndPost"
                                      : initialReview
                                        ? "updateReview"
                                        : "postReview"
                            )}
                            <Icon name="arrow" size={15} />
                        </button>
                    </div>
                </form>
                {login && !token && (
                    <section className="review-login">
                        <p role="status">{t("reviewLoginHint")}</p>
                        <AdminLoginForm />
                    </section>
                )}
            </div>
        </div>
    );
}
