import { useEffect, useState } from "react";
import type { Review } from "./Review";
import ReviewList from "./ReviewList";
import ReviewForm from "./ReviewForm";
import { useAdminSession } from "../auth/useAdminSession";

type ReviewSectionProps = {
    attractionId: number;
    // reviews: Review[];
};

export default function ReviewSection({ attractionId }: ReviewSectionProps) {
    const [reviews, setReviews] = useState<Review[] | null >(null);
    const [error, setError] = useState("");
    const { token } = useAdminSession();
    const [editingId, setEditingId] = useState<number | null>(null);
    const [saveMessage, setSaveMessage] = useState("");
    const editingReview = reviews?.find((review) => review.id === editingId && review.is_mine);
    
    // function handleReviewCreated(savedReview: Review) {
    //     setReviews((previous) => [savedReview, ...(previous ?? [])]);
    // }
    function handleReviewSaved(savedReview: Review) {
        setReviews((previous) => {
            const list = previous ?? [];
            
            // if (list.some((review) => review.id === savedReview.id)) {
            if (editingId !== null) {
                return list.map((review) =>
                    review.id === savedReview.id ? savedReview : review
            );
            }

            return [savedReview, ...list];
        });

        setSaveMessage(editingId === null ? "리뷰를 등록했어요." : "리뷰를 수정했어요.");
        setEditingId(null);
    }

    function handleReviewDeleted(id: number) {
        setReviews((previous) => previous?.filter((review) => review.id !== id) ?? null);
        setEditingId((current) => current === id ? null : current);
        setSaveMessage("리뷰를 삭제했어요.");
    }

    useEffect(() => {
        const controller = new AbortController();

        async function loadReviews() {
            setError("");
            setReviews(null);

            try {
                const response = await fetch(`/api/places/${attractionId}/reviews`, {
                    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error("리뷰를 불러오지 못했어요.");
                }

                const data: Review[] = await response.json();
                // setReviews(data);

                if (!controller.signal.aborted) {
                    setReviews(data);
                }
            } catch {
                if (!controller.signal.aborted) {
                    setError("리뷰를 불러오지 못했어요.");
                }
            }
        }

        void loadReviews();

        return () => controller.abort();
    // }, [attractionId]);
    }, [attractionId, token]);

    if (error) {
        return <p role="alert">{error}</p>;
    }

    if (reviews === null) {
        return <p>리뷰를 불러오는 중…</p>;
    }

    const reviewCount = reviews.length;
    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = reviewCount > 0 ? (totalRating / reviewCount).toFixed(1) : null;

    return (
        <section>
            {/* <h3>리뷰</h3> */}
            <h3>
                리뷰 {reviewCount}개
                {averageRating !== null && ` 평균 ${averageRating}점`}
            </h3>
            
            {token && (
                    <>
                    <ReviewForm
                        key={editingReview?.id ?? "new"}
                        attractionId={attractionId}
                        token={token}
                        // onCreated={handleReviewCreated}
                        initialReview={editingReview}
                        onSaved={handleReviewSaved}
                    />
                    {editingReview && (
                        <button type="button" onClick={() => setEditingId(null)}>
                            수정 취소
                        </button>
                    )}
                    </>
            )}

            <p role="status">{saveMessage}</p>
            <ReviewList 
                reviews={reviews} 
                token={token}
                onEdit={setEditingId} 
                onDeleted={handleReviewDeleted} 
            />
            {/* <ReviewList reviews={reviews} /> */}
        </section>
    );
}