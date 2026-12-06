import { supabase, getUserClient } from "../config/dbConnect.js";

const attractionColumns = "id, name, address, region, category, phone, description, image_url, latitude, longitude, created_at";

export async function findAllAttractions() {
    const { data, error } = await supabase
        .from("attractions")
        .select(attractionColumns)
        .order("id", { ascending: true });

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

export async function updateAttractionById(id, attraction, token) {
    const client = getUserClient(token);

    return await client
        .from("attractions")
        .update({
            name: attraction.name,
            address: attraction.address,
            region: attraction.region,
            category: attraction.category,
            phone: attraction.phone,
            description: attraction.description,
            image_url: attraction.image_url,
            latitude: attraction.latitude,
            longitude: attraction.longitude,
        })
        .eq("id", id)
        .select(attractionColumns)
        .maybeSingle();
}

export async function deleteAttractionById(id, token) {
    const client = getUserClient(token);

    return await client
        .from("attractions")
        .delete()
        .eq("id", id)
        .select("id")
        .maybeSingle();
}