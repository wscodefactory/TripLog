import { supabase, getUserClient } from "../config/dbConnect.js";
import { updatePlace } from "./updatePlace.js";

const attractionColumns = "id, name, address, region, category, phone, description, image_url, latitude, longitude, created_at";

export async function findAllAttractions(ids) {
    const query = supabase
        .from("attraction_catalog")
        .select(`${attractionColumns}, review_count, average_rating`)
        .order("id", { ascending: true });
    const { data, error } = await (ids ? query.in("id", ids) : query);

    if (error) {
        throw error;
    }

    return data;
}

export async function findAttractionById(id) {
    const { data, error } = await supabase
        .from("attractions")
        .select(attractionColumns)
        .eq("id", id)
        .maybeSingle();

    if (error) {
        throw error;
    }
    return data;
}

export async function insertAttraction(attraction, token) {
    const client = getUserClient(token);

    return await client
        .from("attractions")
        .insert(attraction)
        .select(attractionColumns)
        .single();
}

export async function updateAttractionById(id, attraction, token, previousUrl) {
    const client = getUserClient(token);
    return updatePlace(client, "attractions", attractionColumns, id, attraction, previousUrl);
}

export async function deleteAttractionById(id, token) {
    const client = getUserClient(token);

    return await client
        .from("attractions")
        .delete()
        .eq("id", id)
        .select("id, image_url")
        .maybeSingle();
}
