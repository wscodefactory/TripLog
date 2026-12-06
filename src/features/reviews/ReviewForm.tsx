import { useState, type FormEvent } from "react";
import type { Review } from "./Review";

type ReviewFormProps = {
    attractionId: number;
    token: string;
    // onCreated: (review: Review) => void;
    initialReview: Review | undefined;
    onSaved: (review: Review) => void;
};

export default function ReviewForm({ 
    attractionId,
    token,
    // onCreated 
    initialReview,
    onSaved
}: ReviewFormProps) {
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;

        const form = event.currentTarget;
        const formData = new FormData(form);
        const rating = Number(formData.get("rating"));
        const content = String(formData.get("content") ?? "").trim();

        if (!content) {
            setMessage("리뷰 내용을 입력하세요.");
            return;
        }

        setIsSaving(true);
        setMessage("");

        try 
        {
            // const response = await fetch(`/api/places/${attractionId}/reviews`, {
            const baseUrl = `/api/places/${attractionId}/reviews`;
            const url = initialReview ? `${baseUrl}/${initialReview.id}` : baseUrl;

            const response = await fetch(url, {
                // method: "POST",
                method: initialReview ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ rating, content }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message ?? "리뷰를 저장하지 못했어요.");
            }

            const savedReview: Review = await response.json();
            // onCreated(savedReview);
            onSaved(savedReview);
            form.reset();
            // setMessage("리뷰가 등록되었습니다.");
            // setMessage(initialReview ? "리뷰가 수정되었습니다." : "리뷰가 등록되었습니다.");
        } catch (error) {
            setMessage(error instanceof Error ? error.message : "리뷰를 저장하지 못했어요.");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <p>
                <label>
                    별점
                    {/* <select name="rating" defaultValue="5"> */}
                    <select name="rating" defaultValue={initialReview?.rating ?? 5}>
                        {[5, 4, 3, 2, 1].map((score) => (
                            <option key={score} value={score}>{score}점</option>
                        ))}
                    </select>
                </label>
            </p>

            <p>
                <label>
                    리뷰 내용
                    {/* <textarea name="content" required /> */}
                    <textarea name="content" defaultValue={initialReview?.content ?? ""} required />
                </label>
            </p>

            <button type="submit" disabled={isSaving}>
                {/* {isSaving ? "등록 중..." : "리뷰 등록"} */}
                {isSaving ? "저장 중…" : initialReview ? "리뷰 수정" : "리뷰 등록"}
            </button>
            <p role="status">{message}</p>
        </form>
    );
}