import type { VisitStop } from "./JournalRouteMap";
import type { WalkTrackPoint } from "../routes/walking/WalkingJournalContext";

export type Entry = {
    id: string;
    title: string;
    date: string;
    note: string;
    walk_points?: VisitStop[];
    budget?: number | null;
    costs?: number[];
    photos?: string[];
    gps_track?: WalkTrackPoint[];
    guest_source_id?: string | null;
};

export const deviceJournalKey = "triplog-device-journal";

export function readEntries(): Entry[] {
    const rows: unknown = JSON.parse(localStorage.getItem(deviceJournalKey) ?? "[]");
    if (!Array.isArray(rows)) throw new Error("이 브라우저의 여행 기록을 읽지 못했어요.");
    return rows.filter(
        (entry): entry is Entry =>
            entry && ["id", "title", "date", "note"].every(field => typeof entry[field] === "string"),
    );
}

export function remainingEntries(local: Entry[], imported: (string | null | undefined)[]) {
    const seen = new Set(imported);
    return local.filter(entry => {
        if (seen.has(entry.id)) return false;
        seen.add(entry.id);
        return true;
    });
}

export function importPayload(entry: Entry) {
    const {id, title, date, note, budget, costs, photos, walk_points, gps_track} = entry;
    return {guest_source_id: id, title, date, note, budget, costs, photos, walk_points, gps_track};
}
