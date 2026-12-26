import { getUserClient } from "../config/dbConnect.js";

export async function findMyAttractionFavorites(token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("attraction_favorites")
        .select("attraction_id, created_at, folder")
        .order("created_at", { ascending: false })
        .order("attraction_id", { ascending: true });

    if (error) {
        throw error;
    }

    return data;
}

export async function insertAttractionFavorite(attractionId, userId, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("attraction_favorites")
        .insert({
            user_id: userId,
            attraction_id: attractionId,
        })
        .select("attraction_id, created_at, folder")
        .single();

    if (error) {
        throw error;
    }

    return data;
}

export async function deleteAttractionFavorite(attractionId, userId, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("attraction_favorites")
        .delete()
        .eq("user_id", userId)
        .eq("attraction_id", attractionId)
        .select("attraction_id")
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data;
}

export async function findMyRestaurantFavorites(token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("restaurant_favorites")
        .select("restaurant_id, created_at, folder")
        .order("created_at", { ascending: false })
        .order("restaurant_id", { ascending: true });

    if (error) {
        throw error;
    }

    return data;
}

export async function insertRestaurantFavorite(restaurantId, userId, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("restaurant_favorites")
        .insert({
            user_id: userId,
            restaurant_id: restaurantId,
        })
        .select("restaurant_id, created_at, folder")
        .single();

    if (error) {
        throw error;
    }

    return data;
}

export async function deleteRestaurantFavorite(restaurantId, userId, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("restaurant_favorites")
        .delete()
        .eq("user_id", userId)
        .eq("restaurant_id", restaurantId)
        .select("restaurant_id")
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data;
}