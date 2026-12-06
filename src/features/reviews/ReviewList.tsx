import { useState } from "react";
import type { Review } from "./Review";
// import ReviewDeleteButton from "./ReviewDeleteButton";
import ReviewItem from "./ReviewItem";
import ReviewFilter from "./ReviewFilters";


type ReviewListProps = {
    reviews: Review[];
    token?: string;
    onEdit: (id: number) => void;
    onDeleted: (id: number) => void;
};

// export default function ReviewList({ reviews }: ReviewListProps) {
export default function ReviewList({ reviews, token, onEdit, onDeleted }: ReviewListProps) {
    const [highestFirst, setHighestFirst] = useState(false);

    const [mineOnly, setMineOnly] = useState(false);

    const filteredReviews = token && mineOnly ? reviews.filter((review) => review.is_mine) : reviews;
    // const visibleReviews = highestFirst ? [...reviews].sort((a, b) => b.rating - a.rating) : reviews;
    const visibleReviews = highestFirst
        ? [...filteredReviews].sort((a, b) => b.rating - a.rating)
        : filteredReviews;
    
    if (reviews.length === 0) {
        return <p>아직 리뷰가 없어요.</p>;
    }

    return (
        <>
            {/* <label>
                <input
                    type="checkbox"
                    checked={highestFirst}
                    onChange={(event) => setHighestFirst(event.target.checked)}
                />
                별점 높은 순으로 보기
            </label>

            {token && (
                <label>
                    <input
                        type="checkbox"
                        checked={mineOnly}
                        onChange={(event) => setMineOnly(event.target.checked)}
                    />
                    내 리뷰만 보기
                </label>
            )} */}

            <ReviewFilter
                highestFirst={highestFirst}
                mineOnly={mineOnly}
                isLoggedIn={Boolean(token)}
                onHighestFirstChange={setHighestFirst}
                onMineOnlyChange={setMineOnly}
            />

            {visibleReviews.length === 0 && (
                <p>내가 쓴 리뷰가 아직 없어요.</p>
            )}

            {/* <ul>

                // {reviews.map(({ id, rating, content }) => 
               // reviews.map(({ id,attraction_id, rating, content, created_at, updated_at, is_mine }) => ( 
                {visibleReviews.map(({ id, attraction_id, rating, content, created_at, updated_at, is_mine }) => (
                    <li key={id}>
                        <strong>별점 {rating}점</strong> 
                        <p>{content}</p>

                        <small>
                            작성일{" "}
                            <time dateTime={created_at}>
                                {new Date(created_at).toLocaleString("ko-KR", {
                                    year: "numeric",
                                    month: "long",
                                    day: "numeric",
                                    timeZone: "Asia/Seoul",
                                })}
                            </time>

                            {updated_at && Date.parse(updated_at) > Date.parse(created_at) && (
                                <span>수정됨</span>
                            )}
                        </small>

                        {is_mine && (
                            // <button type="button" disabled>수정</button>
                            <button type="button" onClick={() => onEdit(id)}>수정</button>
                        )}

                        {token && is_mine && (
                            <>
                                <button type="button" onClick={() => onEdit(id)}>수정</button>
                                <ReviewDeleteButton
                                    attractionId={attraction_id}
                                    reviewId={id}
                                    token={token}
                                    onDeleted={onDeleted}
                                />
                            </>
                        )}
                    </li>
                ))}
            </ul>  */}
            <ul>
                {visibleReviews.map((review) => (
                    <ReviewItem
                        key={review.id}
                        review={review}
                        token={token}
                        onEdit={onEdit}
                        onDeleted={onDeleted}
                    />
                ))}
            </ul>
        </>
    );
}
