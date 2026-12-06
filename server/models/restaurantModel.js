import { supabase, getUserClient } from "../config/dbConnect.js";
import { updatePlace } from "./updatePlace.js";

const restaurantColumns = "id, name, address, region, food_category, phone, description, image_url, latitude, longitude, created_at";
const menuColumns = "id, restaurant_id, name, price, description";

export async function findAllRestaurants(ids) {
    const query = supabase
        .from("restaurant_catalog")
        .select(`${restaurantColumns}, review_count, average_rating`)
        .order("id", { ascending: true });
    const { data, error } = await (ids ? query.in("id", ids) : query);

    if (error) {
        throw error;
    }

    return data;
}

export async function insertRestaurant(restaurant, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("restaurants")
        .insert({
            name: restaurant.name,
            address: restaurant.address ?? null,
            region: restaurant.region ?? null,
            food_category: restaurant.food_category ?? null,
            phone: restaurant.phone ?? null,
            description: restaurant.description ?? null,
            image_url: restaurant.image_url ?? null,
            latitude: restaurant.latitude ?? null,
            longitude: restaurant.longitude ?? null,
        })
        .select(restaurantColumns)
        .single();

    if (error) {
        throw error;
    }

    return data;
}

export async function updateRestaurantById(id, restaurant, token, previousUrl) {
    const client = getUserClient(token);
    const { data, error } = await updatePlace(client, "restaurants", restaurantColumns, id, restaurant, previousUrl);
    if (error) throw error;
    return data;
}

export async function deleteRestaurantById(id, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("restaurants")
        .delete()
        .eq("id", id)
        .select("id, image_url")
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data;
}

export async function findMenuByRestaurantId(restaurantId, ids) {
    const query = supabase
        .from("restaurant_menus")
        .select(menuColumns)
        .eq("restaurant_id", restaurantId)
        .order("id", { ascending: true });
    const { data, error } = await (ids ? query.in("id", ids) : query);

    if (error) {
        throw error;
    }

    return data;
}

export async function insertRestaurantMenu(restaurantId, menu, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("restaurant_menus")
        .insert({
            restaurant_id: restaurantId,
            name: menu.name,
            price: menu.price,
            description: menu.description ?? null,
        })
        .select(menuColumns)
        .single();

    if (error) {
        throw error;
    }

    return data;
}

export async function updateRestaurantMenuById(restaurantId, menuId, menu, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("restaurant_menus")
        .update({
            name: menu.name,
            price: menu.price,
            description: menu.description ?? null,
        })
        .eq("restaurant_id", restaurantId)
        .eq("id", menuId)
        .select(menuColumns)
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data;
}

export async function deleteRestaurantMenuById(restaurantId, menuId, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("restaurant_menus")
        .delete()
        .eq("restaurant_id", restaurantId)
        .eq("id", menuId)
        .select("id")
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data;
}
