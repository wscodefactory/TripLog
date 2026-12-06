import { supabase, getUserClient } from "../config/dbConnect.js";

// export async function findReviewsByAttractionId(attractionId, viewerId = null) {
//     const { data, error } = await supabase
//         .from("reviews")
//         .select("id, attraction_id, user_id, rating, content, created_at, updated_at")
//         .eq("attraction_id", attractionId)
//         .order("created_at", { ascending: false })
//         .order("id", { ascending: false });
        
//     if (error) {
//         throw error;
//     }

//     // return data;
//     return data.map(({ user_id, ...review}) => ({
//         ...review,
//         is_mine: viewerId !== null && user_id === viewerId
//     }));
// }

export function findReviewsByAttractionId(attractionId, viewerId = null) {
    return findPlaceReviews("attraction_reviews", "attraction_id", attractionId, viewerId);
}

export function findReviewsByRestaurantId(restaurantId, viewerId = null) {
    return findPlaceReviews("restaurant_reviews", "restaurant_id", restaurantId, viewerId);
}

async function findPlaceReviews(table, placeIdColumn, placeId, viewerId = null) {
    const { data, error } = await supabase
        .from(table)
        .select(`id, ${placeIdColumn}, user_id, rating, content, author_nickname, created_at, updated_at`)
        .eq(placeIdColumn, placeId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false });

    if (error) {
        throw error;
    }

    return data.map(({ user_id, ...review }) => ({
        ...review,
        is_mine: viewerId !== null && user_id === viewerId
    }));
}

// export async function insertReview(attractionId, userId, review, token) {
//     const client = getUserClient(token);

//     const { data, error } = await client
//         .from("attraction_reviews")
//         .insert({
//             attraction_id: attractionId,
//             user_id: userId,
//             rating: review.rating,
//             content: review.content,
//         })
//         .select("id, attraction_id, rating, content, created_at, updated_at")
//         .single();

//     if (error) {
//         throw error;
//     }

//     return data;
// }
export function insertReview(attractionId, userId, review, token) {
    return insertPlaceReview("attraction_reviews", "attraction_id", attractionId, userId, review, token);
}

export function insertRestaurantReview(restaurantId, userId, review, token) {
    return insertPlaceReview("restaurant_reviews", "restaurant_id", restaurantId, userId, review, token);
}

async function insertPlaceReview(table, placeIdColumn, placeId, userId, review, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from(table)
        .insert({ [placeIdColumn]: placeId, user_id: userId, rating: review.rating, content: review.content, author_nickname: review.author_nickname })
        .select(`id, ${placeIdColumn}, rating, content, author_nickname, created_at, updated_at`)
        .single();

    if (error) {
        throw error;
    }

    return data;
}

// export async function updateReviewById(attractionId, reviewId, userId, review, token) {
//     const client = getUserClient(token);

//     const { data, error } = await client
//         .from("attraction_reviews")
//         .update({
//             rating: review.rating,
//             content: review.content,
//             updated_at: new Date().toISOString(),
//         })
//         .eq("attraction_id", attractionId)
//         .eq("id", reviewId)
//         .eq("user_id", userId)
//         .select("id, attraction_id, rating, content, created_at, updated_at")
//         .maybeSingle();
        
//     if (error) {
//         throw error;
//     }
//     return data;
// }
export function updateReviewById(attractionId, reviewId, userId, review, token) {
    return updatePlaceReview("attraction_reviews", "attraction_id", attractionId, reviewId, userId, review, token);
}

export function updateRestaurantReviewById(restaurantId, reviewId, userId, review, token) {
    return updatePlaceReview("restaurant_reviews", "restaurant_id", restaurantId, reviewId, userId, review, token);
}  

async function updatePlaceReview(table, placeIdColumn, placeId, reviewId, userId, review, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from(table)
        .update({rating: review.rating, content: review.content, updated_at: new Date().toISOString()})
        .eq(placeIdColumn, placeId)
        .eq("id", reviewId)
        .eq("user_id", userId)
        .select(`id, ${placeIdColumn}, rating, content, author_nickname, created_at, updated_at`)
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data;
}

// export async function deleteReviewById(attractionId, reviewId, userId, token) {
//     const client = getUserClient(token);

//     const { data, error } = await client
//         .from("attraction_reviews")
//         .delete()
//         .eq("attraction_id", attractionId)
//         .eq("id", reviewId)
//         .eq("user_id", userId)
//         .select("id")
//         .maybeSingle();
        
//     if (error) {
//         throw error;
//     }
//     return data;
// }
export function deleteReviewById(attractionId, reviewId, userId, token) {
    return deletePlaceReview("attraction_reviews", "attraction_id", attractionId, reviewId, userId, token);
}

export function deleteRestaurantReviewById(restaurantId, reviewId, userId, token) {
    return deletePlaceReview("restaurant_reviews", "restaurant_id", restaurantId, reviewId, userId, token);
}

async function deletePlaceReview(table, placeIdColumn, placeId, reviewId, userId, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from(table)
        .delete()
        .eq(placeIdColumn, placeId)
        .eq("id", reviewId)
        .eq("user_id", userId)
        .select("id")
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data;
}