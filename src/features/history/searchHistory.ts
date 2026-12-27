import { plansFor, updatePlans, type Plan, type PlanAction } from "./itineraries.ts";
import type { PlaceCategory } from "../../components/place/PlaceCategorySelector";
import { readPreference, type LanguagePreference } from "../../i18n/languagePreference.ts";
import type { RoutePoint } from "../routes/RoutePointSearch";
import { addRecentPoint, isPoint, pointKey, readRecentPoints, saveRecentPoints } from "../routes/recentRoutePoints.ts";

type Theme = "light" | "dark";

const legacyCategoryKey = "triplog-place-category";

function readLegacyCategory(): PlaceCategory | null {
    try {
        const value = sessionStorage.getItem(legacyCategoryKey);
        return value === "restaurants" || value === "attractions" ? value : null;
    } catch { return null; }
}

function readTheme(): Theme | null {
    try {
        const value = localStorage.getItem("triplog-theme");
        return value === "dark" || value === "light" ? value : null;
    } catch { return null; }
}

function readLanguage(): LanguagePreference | null {
    try {
        const value = readPreference(localStorage);
        return value !== "auto" || localStorage.getItem("triplog.languagePreference") === "auto" ? value : null;
    } catch { return null; }
}

export type Lists = {
    itineraries: Plan[] | null;
    admin_place_category: PlaceCategory | null;
    language_preference: LanguagePreference | null;
    theme: Theme | null;
    route_points: RoutePoint[] | null;
    search_terms: string[] | null;
    course_keys: string[] | null;
    recent_places: string[] | null;
};
export type HistoryRow = Lists & { revision: string };
export type Change =
    | { type: "plan"; id: string; action: PlanAction }
    | { type: "setAdminCategory"; category: PlaceCategory }
    | { type: "setLanguage"; preference: LanguagePreference }
    | { type: "setTheme"; theme: Theme }
    | { type: "addStop" | "removeStop"; key: string }
    | { type: "viewPlace"; key: string }
    | { type: "clearPlaces" }
    | { type: "moveStop"; key: string; target: string; after: boolean }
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

const placeKeyPattern = /^(attractions|restaurants)\/[1-9]\d{0,18}$/;

function cleanKeys(value: unknown, max: number): string[] {
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter(key => typeof key === "string" && placeKeyPattern.test(key)))].slice(0, max);
}

function readKeys(key: string, max: number) {
    try {
        return cleanKeys(JSON.parse(localStorage.getItem(key) ?? "[]"), max);
    } catch { return []; }
}

function saveKeys(key: string, keys: string[]) {
    try {
        if (keys.length) localStorage.setItem(key, JSON.stringify(keys));
        else localStorage.removeItem(key);
    } catch { /* 저장소가 차단되어도 계정 동기화는 계속해요. */ }
}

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
    const course = lists.course_keys ?? [];
    switch (change.type) {
        case "plan": {
            const items = updatePlans(plansFor(lists.itineraries, lists.course_keys), change.id, change.action);
            // 기본 코스는 이전 버전에서도 읽을 수 있도록 기존 열에 유지해요.
            return { ...lists, course_keys: items[0].keys, itineraries: [{ ...items[0], keys: [] }, ...items.slice(1)] };
        }
        case "setAdminCategory":
            return { ...lists, admin_place_category: change.category };
        case "setLanguage":
            return { ...lists, language_preference: change.preference };
        case "setTheme":
            return { ...lists, theme: change.theme };
        case "viewPlace": {
            if (!placeKeyPattern.test(change.key)) return lists;
            const other = (lists.recent_places ?? []).filter(key => key !== change.key);
            return { ...lists, recent_places: [change.key, ...other].slice(0, 8) };
        }
        case "clearPlaces":
            return { ...lists, recent_places: [] };
        case "addStop":
            if (!placeKeyPattern.test(change.key) || course.includes(change.key) || course.length >= 2000) return lists;
            return { ...lists, course_keys: [...course, change.key] };
        case "removeStop":
            return { ...lists, course_keys: course.filter(key => key !== change.key) };
        case "moveStop": {
            // 다른 기기에서 삭제한 지점은 되살리지 않고, 인덱스 대신 대상 장소를 기준으로 옮겨요.
            if (change.key === change.target || !course.includes(change.key) || !course.includes(change.target)) return lists;
            const next = course.filter(key => key !== change.key);
            next.splice(next.indexOf(change.target) + Number(change.after), 0, change.key);
            return { ...lists, course_keys: next };
        }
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

export function createSearchHistory(owner: string, remote: HistoryRemote | null, isAdmin = false) {
    const routeKey = "triplog-route-history:" + owner;
    const termKey = "triplog.queries." + owner;
    const recentKey = "triplog:recent:" + owner;
    const courseKey = "triplog:course:" + owner;
    const local = {
        itineraries: null,
        admin_place_category: remote && isAdmin ? readLegacyCategory() : null,
        theme: readTheme(),
        language_preference: readLanguage(),
        route_points: readRecentPoints(routeKey), search_terms: readTerms(termKey),
        recent_places: readKeys(recentKey, 8),
        course_keys: remote ? readKeys(courseKey, 2000) : [],
    };
    let base: Lists = remote ? { itineraries: null, admin_place_category: null, language_preference: null, theme: null, route_points: null, search_terms: null, course_keys: null, recent_places: null } : local;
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
                        itineraries: row?.itineraries ?? null,
                        admin_place_category: row?.admin_place_category ?? null,
                        theme: row?.theme ?? null,
                        language_preference: row?.language_preference ?? null,
                        recent_places: row?.recent_places == null ? null : cleanKeys(row.recent_places, 8),
                        course_keys: row?.course_keys == null ? null : cleanKeys(row.course_keys, 2000),
                        route_points: Array.isArray(row?.route_points) ? row.route_points.filter(isPoint).slice(0, 6) : null,
                        search_terms: row?.search_terms == null ? null : cleanTerms(row.search_terms),
                    };
                }
                // 클라우드에 한 번이라도 저장·삭제한 목록은 이전 기기의 값으로 덮어쓰지 않아요.
                let importNeeded = false;
                const importRecent = migrate && base.recent_places === null && local.recent_places.length > 0;
                if (migrate) {
                    if (base.admin_place_category === null && local.admin_place_category) {
                        base.admin_place_category = local.admin_place_category;
                        importNeeded = true;
                    }
                    if (base.language_preference === null && local.language_preference) {
                        base.language_preference = local.language_preference;
                        importNeeded = true;
                    }
                    if (base.theme === null && local.theme) {
                        base.theme = local.theme;
                        importNeeded = true;
                    }
                    if (importRecent) {
                        base.recent_places = local.recent_places;
                        importNeeded = true;
                    }
                    if (base.course_keys === null && local.course_keys.length) {
                        base.course_keys = local.course_keys;
                        importNeeded = true;
                    }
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
                    if (local.admin_place_category) {
                        try { sessionStorage.removeItem(legacyCategoryKey); }
                        catch { /* 계정에 저장한 값이 우선이에요. */ }
                    }
                    if (importRecent) saveKeys(recentKey, []);
                    if (local.course_keys.length && base.course_keys?.every((key, i) => key === local.course_keys[i])
                        && base.course_keys.length === local.course_keys.length) saveKeys(courseKey, []);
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
        if (change.type === "setAdminCategory" && (!remote || !isAdmin)) return;
        if (change.type === "rememberPoint" && !isPoint(change.point)) return;
        if (remote) {
            changes.push(change);
            notify?.(snapshot("saving"));
            void sync();
        } else {
            base = changeHistory(base, change);
            if (change.type === "setLanguage") {
                try { localStorage.setItem("triplog.languagePreference", change.preference); }
                catch { /* 기기 저장소가 제한되어도 화면 언어는 변경해요. */ }
            } else if (change.type === "setTheme") {
                try { localStorage.setItem("triplog-theme", change.theme); }
                catch { /* 저장소를 차단해도 현재 화면에는 적용해요. */ }
            } else if (change.type === "rememberPoint" || change.type === "removePoint") {
                saveRecentPoints(routeKey, base.route_points ?? []);
            } else if (change.type === "viewPlace" || change.type === "clearPlaces") {
                saveKeys(recentKey, base.recent_places ?? []);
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
