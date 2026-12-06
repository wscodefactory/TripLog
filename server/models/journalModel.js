import { getUserClient } from "../config/dbConnect.js";

export async function findMyJournalEntries(userId, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("journal_entries")
        .select("id, title, date:travel_date, note, walk_points")
        .eq("user_id", userId)
        .order("travel_date", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id", { ascending: false });

    if (error) {
        throw error;
    }

    return data;
}

export async function insertJournalEntry({ title, date, note, walk_points = [] }, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("journal_entries")
        .insert({ title, travel_date: date, note, walk_points })
        .select("id, title, date:travel_date, note, walk_points")
        .single();

    if (error) {
        throw error;
    }

    return data;
}

export async function updateMyJournalEntry(entryId, userId, { title, date, note, walk_points }, token) {
    const client = getUserClient(token);
    const { data, error } = await client
        .from("journal_entries")
        .update({ title, travel_date: date, note, walk_points })
        .eq("id", entryId)
        .eq("user_id", userId)
        .select("id, title, date:travel_date, note, walk_points")
        .maybeSingle();

    if (error) throw error;
    return data;
}

export async function deleteMyJournalEntry(entryId, userId, token) {
    const { data, error } = await getUserClient(token)
        .from("journal_entries")
        .delete()
        .eq("id", entryId)
        .eq("user_id", userId)
        .select("id")
        .maybeSingle();

    if (error) throw error;
    return data;
}
