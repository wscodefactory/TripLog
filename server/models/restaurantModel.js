import { supabase, getUserClient } from "../config/dbConnect.js";
import { updatePlace } from "./updatePlace.js";
import { searchCatalog, withShortRegion } from "./catalogRegions.js";

// const restaurantColumns = "id, name, address, region, food_category, phone, description, image_url, latitude, longitude, created_at";
const restaurantColumns =
    "id, name, address, name_en, name_ja, address_en, address_ja, region, food_category, phone, description, image_url, image_urls, " +
    "latitude, longitude, created_at, business_hours";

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

    return data.map(withShortRegion);
}

export async function searchRestaurants(filters = {}) {
    return searchCatalog("search_restaurants", filters);
}

export async function findRestaurantTextById(id, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("restaurants")
        .select("name, address, description, id, name_en, name_ja, address_en, address_ja")
        .eq("id", id)
        .maybeSingle();

    if (error) throw error;
    return data;
}

export async function insertRestaurant(restaurant, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("restaurants")
        .insert({
            name: restaurant.name,
            address: restaurant.address ?? null,

            name_en: restaurant.name_en,
            name_ja: restaurant.name_ja,
            address_en: restaurant.address_en ?? null,
            address_ja: restaurant.address_ja ?? null,

            region: restaurant.region ?? null,
            food_category: restaurant.food_category ?? null,
            phone: restaurant.phone ?? null,
            business_hours: restaurant.business_hours ?? null,
            description: restaurant.description ?? null,
            image_url: restaurant.image_url ?? null,
            image_urls: restaurant.image_urls ?? [],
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

export async function updateRestaurantById(id, restaurant, token, previousUrl, previousUrls) {
    const client = getUserClient(token);
    const { data, error } = await updatePlace(
        client,
        "restaurants",
        restaurantColumns,
        id,
        restaurant,
        previousUrl,
        previousUrls,
    );
    if (error) throw error;
    return data && withShortRegion(data);
}

export async function deleteRestaurantById(id, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("restaurants")
        .delete()
        .eq("id", id)
        .select("id, image_url, image_urls")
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
