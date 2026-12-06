import { supabase, getUserClient } from "../config/dbConnect.js";

export async function findReviewsByAttractionId(attractionId, viewerId = null) {
    const { data, error } = await supabase
        .from("reviews")
        .select("id, attraction_id, user_id, rating, content, created_at, updated_at")
        .eq("attraction_id", attractionId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false });
        
    if (error) {
        throw error;
    }

    // return data;
    return data.map(({ user_id, ...review}) => ({
        ...review,
        is_mine: viewerId !== null && user_id === viewerId
    }));
}

export async function insertReview(attractionId, userId, review, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("reviews")
        .insert({
            attraction_id: attractionId,
            user_id: userId,
            rating: review.rating,
            content: review.content,
        })
        .select("id, attraction_id, rating, content, created_at, updated_at")
        .single();

    if (error) {
        throw error;
    }

    return data;
}

export async function updateReviewById(attractionId, reviewId, userId, review, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("reviews")
        .update({
            rating: review.rating,
            content: review.content,
            updated_at: new Date().toISOString(),
        })
        .eq("attraction_id", attractionId)
        .eq("id", reviewId)
        .eq("user_id", userId)
        .select("id, attraction_id, rating, content, created_at, updated_at")
        .maybeSingle();
        
    if (error) {
        throw error;
    }
    return data;
}

export async function deleteReviewById(attractionId, reviewId, userId, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("reviews")
        .delete()
        .eq("attraction_id", attractionId)
        .eq("id", reviewId)
        .eq("user_id", userId)
        .select("id")
        .maybeSingle();
        
    if (error) {
        throw error;
    }
    return data;
}