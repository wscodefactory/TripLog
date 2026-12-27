export type Plan = { id: string; name: string; date: string; keys: string[]; visited?: string[]; start?: string; stay?: Record<string, number>; travel?: Record<string, number> };
export type PlanAction =
    | { type: "create"; plan: Plan }
    | { type: "schedule"; start: string; stay: Record<string, number>; travel: Record<string, number> }
    | { type: "visit"; key: string; done: boolean }
    | { type: "order"; before: string[]; keys: string[] }
    | { type: "delete" }
    | { type: "rename"; name: string; date: string }
    | { type: "addStop" | "removeStop"; key: string }
    | { type: "moveStop"; key: string; target: string; after: boolean };

export const validKey = /^(attractions|restaurants)\/[1-9]\d{0,18}$/;
export const mainPlan = { id: "main", name: "", date: "", keys: [] as string[] };

export function plansFor(stored: Plan[] | null, original: string[] | null): Plan[] {
    const valid = (stored ?? []).filter(p => p && typeof p.id === "string" && typeof p.name === "string"
        && typeof p.date === "string" && Array.isArray(p.keys) && p.keys.every(k => typeof k === "string" && validKey.test(k)));
    const main = valid.find(p => p.id === "main") ?? mainPlan;
    return [{ ...main, keys: original ?? [] }, ...valid.filter(p => p.id !== "main")].map(p => ({
        ...p, visited: Array.isArray(p.visited) ? p.visited.filter(k=>p.keys.includes(k)) : [],
    }));
}

export function updatePlans(plans: Plan[], id: string, action: PlanAction): Plan[] {
    if (action.type === "create") {
        if (!action.plan.name.trim() || plans.length >= 100 || plans.some(p => p.id === action.plan.id)) return plans;
        return [...plans, action.plan];
    }
    if (action.type === "delete") return plans.filter(p => p.id === "main" || p.id !== id);
    return plans.map(p => {
        if (id !== p.id) return p;
        const keys = p.keys;
        switch (action.type) {
            case "order": {
                // 제안 이후 다른 기기에서 수정한 코스는 덮어쓰지 않아요.
                const locked = Math.max(0,...(p.visited ?? []).map(k=>keys.indexOf(k)));
                if (keys.length!==action.before.length || keys.length!==action.keys.length ||
                    new Set(action.keys).size!==keys.length || keys.some((k,i)=>k!==action.before[i] ||
                        !action.keys.includes(k) || (i<=locked && action.keys[i]!==k))) return p;
                return { ...p, keys: action.keys };
            }
            case "visit": {
                if (!keys.includes(action.key)) return p;
                const visited = new Set(p.visited ?? []);
                if (action.done) visited.add(action.key);
                else visited.delete(action.key);
                return { ...p, visited: [...visited] };
            }
            case "schedule": return { ...p, start: action.start, stay: action.stay, travel: action.travel };
            case "rename": return action.name.trim() ? { ...p, name: action.name.trim(), date: action.date } : p;
            case "addStop":
                return validKey.test(action.key) && !keys.includes(action.key) && keys.length < 2000
                    ? { ...p, keys: [...keys, action.key] } : p;
            case "removeStop": return { ...p, keys: keys.filter(k => k !== action.key), visited: p.visited?.filter(k => k !== action.key) };
            case "moveStop": {
                if (!keys.includes(action.key) || !keys.includes(action.target) || action.key === action.target) return p;
                const next = keys.filter(k => k !== action.key);
                next.splice(next.indexOf(action.target) + Number(action.after), 0, action.key);
                return { ...p, keys: next };
            }
        }
    });
}
