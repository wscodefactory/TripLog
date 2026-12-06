import { getBearerToken, isValidId } from "../utils/requestParams.js";
import { 
    findReviewsByAttractionId,
    findReviewsByRestaurantId,
    insertReview,
    insertRestaurantReview,
    updateReviewById,
    updateRestaurantReviewById,
    deleteReviewById,
    deleteRestaurantReviewById
} from "../models/reviewModel.js";
import { supabase } from "../config/dbConnect.js";

// export async function getAttractionReviews(req, res) {
//     const { id } = req.params;

//     if (!isValidId(id)) {
//         return res.status(400).json({ message: "잘못된 관광지 ID입니다." });
//     }

//     try {
//         // const reviews = await findReviewsByAttractionId(id);
//         const token = getBearerToken(req);
//         let viewerId = null;

//         if (token) {
//             const { data, error } = await supabase.auth.getUser(token);

//             if (error || !data.user) {
//                 return res.status(401).json({ message: "다시 로그인해 주세요." });
//             }

//             viewerId = data.user.id;
//         }
        
//         res.set("Cache-Control", "private, no-store");
//         const reviews = await findReviewsByAttractionId(id, viewerId);

//         return res.json(reviews);
//     } catch (error) {
//         console.error("리뷰 조회 실패: ", error.message);
//         return res.status(500).json({ message: "리뷰를 불러오지 못했어요." });
//     }
// }

export async function getAttractionReviews(req, res) {
    return getPlaceReviews(req, res, findReviewsByAttractionId, "관광지");
}

export async function getRestaurantReviews(req, res) {
    return getPlaceReviews(req, res, findReviewsByRestaurantId, "맛집");
}

async function getPlaceReviews(req, res, findReviews, placeName) {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ message: `잘못된 ${placeName} ID입니다.` });
    }

    try {
        const token = getBearerToken(req);
        let viewerId = null;

        if (token) {
            const { data, error } = await supabase.auth.getUser(token);

            if (error || !data.user) {
                return res.status(401).json({ message: "다시 로그인해 주세요." });
            }

            viewerId = data.user.id;
        }
        
        res.set("Cache-Control", "private, no-store");
        const reviews = await findReviews(id, viewerId);
        return res.json(reviews);
    } catch (error) {
        console.error("리뷰 조회 실패: ", error.message);
        return res.status(500).json({ message: "리뷰를 불러오지 못했어요." });
    }
}

// export async function createReview(req, res) {
export function createReview(req, res) {
    return createPlaceReview(req, res, insertReview, "관광지");
}

export function createRestaurantReview(req, res) {
    return createPlaceReview(req, res, insertRestaurantReview, "맛집");
}

async function createPlaceReview(req, res, saveReview, placeName) {
    const token = getBearerToken(req);

    if (!token) {
        return res.status(401).json({ message: "리뷰를 작성하려면 로그인해 주세요." });
    }

    const { id } = req.params;
    if (!isValidId(id)) {
        // return res.status(400).json({ message: "잘못된 관광지 ID입니다." });
        return res.status(400).json({ message: `잘못된 ${placeName} ID입니다.` });
    }

    const { rating, content } = req.body ?? {};

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return res.status(400).json({ message: "별점은 1~5점까지 선택해 주세요." });
    }

    if (typeof content !== "string" || !content.trim()) {
        return res.status(400).json({ message: "리뷰 내용을 입력해 주세요." });
    }

    try {
        const { data, error } = await supabase.auth.getUser(token);
        if (error || !data.user) {
            return res.status(401).json({ message: "다시 로그인해 주세요."});
        }

        const nickname = data.user.user_metadata?.nickname;
        const review = {
            rating,
            content: content.trim(),
            author_nickname: typeof nickname === "string" ? nickname.trim() || null : null,
        };
        // const savedReview = await insertReview(id, data.user.id, review, token);
        const savedReview = await saveReview(id, data.user.id, review, token);
        // return res.status(201).json(savedReview);
        return res.status(201).json({ ...savedReview, is_mine: true });
    } catch (error) {
        console.error("리뷰 등록 실패: ", error.message);
        return res.status(500).json({ message: "리뷰를 등록하지 못했어요." });
    }
}

// export async function updateReview(req, res) {
export async function updateReview(req, res) {
    return updatePlaceReview(req, res, updateReviewById, "관광지");
}

export async function updateRestaurantReview(req, res) {
    return updatePlaceReview(req, res, updateRestaurantReviewById, "맛집");
}

async function updatePlaceReview(req, res, saveChanges, placeName) {
    const token = getBearerToken(req);

    if (!token) {
        return res.status(401).json({ message: "리뷰를 수정하려면 로그인해 주세요." });
    }

    const { id, reviewId } = req.params;

    if (!isValidId(id)) {
        // return res.status(400).json({ message: "잘못된 관광지 ID입니다." });
        return res.status(400).json({ message: `잘못된 ${placeName} ID입니다.` });
    }

    if (!isValidId(reviewId)) {
        return res.status(400).json({ message: "잘못된 리뷰 ID입니다." });
    }

    const { rating, content } = req.body ?? {};

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return res.status(400).json({ message: "별점은 1~5점까지 선택해 주세요." });
    }

    if (typeof content !== "string" || !content.trim()) {
        return res.status(400).json({ message: "리뷰 내용을 입력해 주세요." });
    }

    try {
        const { data, error } = await supabase.auth.getUser(token);
        if (error || !data.user) {
            return res.status(401).json({ message: "다시 로그인해 주세요." });
        }

        const review = { rating, content: content.trim() };
        // const updatedReview = await updateReviewById(
        //     id, reviewId, data.user.id, review, token
        // );
        const updatedReview = await saveChanges( id, reviewId, data.user.id, review, token );

        if (updatedReview === null) {
            return res.status(404).json({ message: "수정할 리뷰를 찾을 수 없어요." });
        }

        // return res.json(updatedReview);
        return res.json({ ...updatedReview, is_mine: true });
    } catch (error) {
        console.error("리뷰 수정 실패: ", error.message);
        return res.status(500).json({ message: "리뷰를 수정하지 못했어요." });
    }
}

// export async function deleteReview(req, res) {
export async function deleteReview(req, res) {
    return deletePlaceReview(req, res, deleteReviewById, "관광지");
}

export async function deleteRestaurantReview(req, res) {
    return deletePlaceReview(req, res, deleteRestaurantReviewById, "맛집");
}

async function deletePlaceReview(req, res, removeReview, placeName) {
    const token = getBearerToken(req);

    if (!token) {
        return res.status(401).json({ message: "리뷰를 삭제하려면 로그인해 주세요." });
    }

    const { id, reviewId } = req.params;

    if (!isValidId(id)) {
        // return res.status(400).json({ message: "잘못된 관광지 ID입니다." });
        return res.status(400).json({ message: `잘못된 ${placeName} ID입니다.` });
    }

    if (!isValidId(reviewId)) {
        return res.status(400).json({ message: "잘못된 리뷰 ID입니다." });
    }

    try {
        const { data, error } = await supabase.auth.getUser(token);
        if (error || !data.user) {
            return res.status(401).json({ message: "다시 로그인해 주세요." });
        }

        // const deletedReview = await deleteReviewById(id, reviewId, data.user.id, token);
        const deletedReview = await removeReview(id, reviewId, data.user.id, token);

        if (deletedReview === null) {
            return res.status(404).json({ message: "삭제할 리뷰를 찾을 수 없어요." });
        }

        return res.json(deletedReview);
    } catch (error) {
        console.error("리뷰 삭제 실패: ", error.message);
        return res.status(500).json({ message: "리뷰를 삭제하지 못했어요." });
    }
}
