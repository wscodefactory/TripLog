import { getUserClient } from "../config/dbConnect.js";

const journalColumns = "id, title, date:travel_date, note, budget, costs, walk_points, gps_track, guest_source_id";

export async function findMyJournalEntries(userId, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("journal_entries")
        .select(journalColumns)
        .eq("user_id", userId)
        .order("travel_date", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id", { ascending: false });

    if (error) {
        throw error;
    }

    return data;
}

export async function insertJournalEntry({ title, date, note, budget, costs, photos, walk_points = [], gps_track = [], guest_source_id }, token) {
    const client = getUserClient(token);

    const { data, error } = await client
        .from("journal_entries")
        .insert({ title, travel_date: date, note, budget, costs, photos, walk_points, gps_track, guest_source_id })
        .select(journalColumns)
        .single();

    // 응답을 받기 전에 연결이 끊겨 재시도한 경우, 기존 계정 기록은 수정하지 않아요.
    if (guest_source_id && error?.code === "23505") {
        const existing = await client.from("journal_entries")
            .select(journalColumns).eq("guest_source_id", guest_source_id).single();
        if (!existing.error) return existing.data;
    }

    if (error) {
        throw error;
    }

    return data;
}

export async function updateMyJournalEntry(entryId, userId, { title, date, note, budget, costs, photos, walk_points, gps_track }, token) {
    const client = getUserClient(token);
    const { data, error } = await client
        .from("journal_entries")
        .update({ title, travel_date: date, note, budget, costs, photos, walk_points, gps_track })
        .eq("id", entryId)
        .eq("user_id", userId)
        .select(journalColumns)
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
