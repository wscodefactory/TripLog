import type { RoutePoint } from "../routes/RoutePointSearch";
import { addRecentPoint, isPoint, pointKey, readRecentPoints, saveRecentPoints } from "../routes/recentRoutePoints.ts";

export type Lists = { route_points: RoutePoint[] | null; search_terms: string[] | null };
export type HistoryRow = Lists & { revision: string };
export type Change =
    | { type: "rememberPoint"; point: RoutePoint }
    | { type: "removePoint"; key?: string }
    | { type: "rememberTerm"; term: string }
    | { type: "removeTerm"; term?: string };

type Snapshot = Lists & { status: "loading" | "saving" | "ready" | "error" };
export type HistoryRemote = {
    read: () => Promise<HistoryRow | null>;
    write: (lists: Lists, previous: string | undefined) => Promise<string | null>;
    watch: (refresh: () => void) => () => void;
};

function cleanTerms(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    return value.filter(item => typeof item === "string" && item.trim() && item.length <= 300).slice(0, 5);
}

function readTerms(key: string) {
    try {
        return cleanTerms(JSON.parse(sessionStorage.getItem(key) ?? "[]"));
    } catch {
        return [];
    }
}

function saveTerms(key: string, items: string[]) {
    try {
        if (items.length) sessionStorage.setItem(key, JSON.stringify(items));
        else sessionStorage.removeItem(key);
    } catch {
        // 브라우저 저장소가 차단되어도 현재 화면의 검색은 유지해요.
    }
}

export function changeHistory(lists: Lists, change: Change): Lists {
    const points = lists.route_points ?? [];
    const terms = lists.search_terms ?? [];
    switch (change.type) {
        case "rememberPoint":
            if (!isPoint(change.point)) return lists;
            return { ...lists, route_points: addRecentPoint(points, change.point) };
        case "removePoint":
            return { ...lists, route_points: change.key ? points.filter(p => pointKey(p) !== change.key) : [] };
        case "rememberTerm": {
            const term = change.term.trim();
            if (!term || term.length > 300) return lists;
            const rest = terms.filter(item => item.toLowerCase() !== term.toLowerCase());
            return { ...lists, search_terms: [term, ...rest].slice(0, 5) };
        }
        case "removeTerm":
            return { ...lists, search_terms: change.term ? terms.filter(t => t !== change.term) : [] };
    }
}

export function createSearchHistory(owner: string, remote: HistoryRemote | null) {
    const routeKey = "triplog-route-history:" + owner;
    const termKey = "triplog.queries." + owner;
    const local = { route_points: readRecentPoints(routeKey), search_terms: readTerms(termKey) };
    let base: Lists = remote ? { route_points: null, search_terms: null } : local;
    let revision: string | undefined;
    const changes: Change[] = [];
    let notify: ((state: Snapshot) => void) | undefined;
    let busy = false;
    let reload = true;
    let migrate = !!remote;

    function snapshot(status: Snapshot["status"]): Snapshot {
        return { ...changes.reduce(changeHistory, base), status };
    }

    async function sync() {
        if (busy || !remote || !notify) return;
        busy = true;
        let conflicts = 0;
        try {
            while (reload || changes.length) {
                if (!notify) return;
                if (reload) {
                    reload = false;
                    const row = await remote.read();
                    revision = row?.revision;
                    base = {
                        route_points: Array.isArray(row?.route_points) ? row.route_points.filter(isPoint).slice(0, 6) : null,
                        search_terms: row?.search_terms == null ? null : cleanTerms(row.search_terms),
                    };
                }
                // 클라우드에 한 번이라도 저장·삭제한 목록은 이전 기기의 값으로 덮어쓰지 않아요.
                let importNeeded = false;
                if (migrate) {
                    if (base.route_points === null && local.route_points.length) {
                        base.route_points = local.route_points.reduceRight(addRecentPoint, [] as RoutePoint[]);
                        importNeeded = true;
                    }
                    if (base.search_terms === null && local.search_terms.length) {
                        base.search_terms = local.search_terms;
                        importNeeded = true;
                    }
                }
                if (!notify) return;
                if (changes.length || importNeeded) {
                    const count = changes.length;
                    const updated = changes.reduce(changeHistory, base);
                    const saved = await remote.write(updated, revision);
                    // 다른 기기가 먼저 썼으면 최신 목록에 아직 저장하지 않은 동작만 다시 적용해요.
                    if (!saved) {
                        if (++conflicts >= 5) throw new Error("History conflict");
                        reload = true;
                        continue;
                    }
                    revision = saved;
                    base = updated;
                    changes.splice(0, count);
                    conflicts = 0;
                }
                if (migrate) {
                    if (local.route_points.length) saveRecentPoints(routeKey, []);
                    if (local.search_terms.length) saveTerms(termKey, []);
                    migrate = false;
                }
                notify?.(snapshot(changes.length ? "saving" : "ready"));
            }
        } catch {
            reload = true;
            notify?.(snapshot("error"));
        } finally {
            busy = false;
        }
    }

    function refresh() {
        reload = true;
        void sync();
    }

    function dispatch(change: Change) {
        if (change.type === "rememberPoint" && !isPoint(change.point)) return;
        if (remote) {
            changes.push(change);
            notify?.(snapshot("saving"));
            void sync();
        } else {
            base = changeHistory(base, change);
            if (change.type === "rememberPoint" || change.type === "removePoint") {
                saveRecentPoints(routeKey, base.route_points ?? []);
            } else {
                saveTerms(termKey, base.search_terms ?? []);
            }
            notify?.(snapshot("ready"));
        }
    }

    function start(listener: (state: Snapshot) => void) {
        notify = listener;
        const stop = remote?.watch(refresh);
        refresh();
        return () => {
            notify = undefined;
            stop?.();
        };
    }

    return { initial: snapshot(remote ? "loading" : "ready"), dispatch, start, refresh };
}
