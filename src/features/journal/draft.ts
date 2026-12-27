import type { Entry } from "./deviceJournal";
export type Draft = {id: string; changed_at: string; body: Entry};

export function mergeDrafts(...sets: Draft[][]) {
    const map = new Map<string,Draft>();
    for (const set of sets) for (const row of set) {
        if (!row?.body || typeof row.body.title !== "string" || typeof row.body.note !== "string"
            || typeof row.body.date !== "string" || typeof row.body.id !== "string"
            || ![row.body.walk_points,row.body.costs,row.body.photos,row.body.gps_track].every(v => v == null || Array.isArray(v))) continue;
        if ((map.get(row.id)?.changed_at ?? "") < row.changed_at) map.set(row.id,row);
    }
    return [...map.values()].sort((a,b) => b.changed_at.localeCompare(a.changed_at));
}
