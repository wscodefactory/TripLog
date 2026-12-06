import type { Review } from "./Review";
import ReviewDeleteButton from "./ReviewDeleteButton";

type ReviewItemProps = {
    review: Review;
    token: string | undefined;
    onEdit: (id: number) => void;
    onDeleted: (id: number) => void;
};

export default function ReviewItem({ review, token, onEdit, onDeleted }: ReviewItemProps) {
    const { id, attraction_id, rating, content, created_at, updated_at, is_mine } = review;

    return (
        <li>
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
    )
}