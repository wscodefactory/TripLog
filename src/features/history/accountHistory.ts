import { auth } from "../auth/useAdminSession";
import type { HistoryRemote, HistoryRow } from "./searchHistory";

const table = "search_history";
const columns = "revision, route_points, search_terms, course_keys, recent_places, theme, language_preference, admin_place_category, itineraries";

// 휴대폰에서 로컬 HTTP 주소로 접속하면 randomUUID를 지원하지 않을 수 있어요.
function randomId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

export function accountHistory(userId: string): HistoryRemote {
    return {
        async read() {
            const { data, error } = await auth.from(table).select(columns).eq("user_id", userId).maybeSingle();
            if (error) throw error;
            return data as HistoryRow | null;
        },
        async write(lists, previous) {
            const revision = randomId();
            const next = { ...lists, revision };
            const request = previous
                ? auth.from(table).update(next).eq("user_id", userId).eq("revision", previous)
                : auth.from(table).insert({ ...next, user_id: userId });
            const { data, error } = await request.select("revision").maybeSingle();
            if (error?.code === "23505") return null;
            if (error) throw error;
            return data?.revision ?? null;
        },
        watch(refresh) {
            let connected = false;
            const channel = auth.channel("history-" + randomId())
                .on("postgres_changes", {
                    event: "*", schema: "public", table, filter: "user_id=eq." + userId,
                }, refresh)
                .subscribe(status => {
                    connected = status === "SUBSCRIBED";
                    if (connected) refresh();
                });
            const visible = () => { if (!document.hidden) refresh(); };
            const timer = window.setInterval(() => { if (!connected) visible(); }, 30000);
            window.addEventListener("online", refresh);
            window.addEventListener("focus", visible);
            document.addEventListener("visibilitychange", visible);
            return () => {
                window.clearInterval(timer);
                window.removeEventListener("online", refresh);
                window.removeEventListener("focus", visible);
                document.removeEventListener("visibilitychange", visible);
                void auth.removeChannel(channel);
            };
        },
    };
}
