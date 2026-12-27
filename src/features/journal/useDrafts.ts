import { useEffect, useEffectEvent, useRef, useState } from "react";
import { auth } from "../auth/useAdminSession";
import { mergeDrafts, type Draft } from "./draft";

export function useDrafts(owner: string | null, onLoad: (rows: Draft[]) => void) {
    const loaded = useEffectEvent(onLoad);
    const prefix = "triplog.draft." + (owner ?? "guest") + ".";
    const [items, setItems] = useState<Draft[]>([]);
    const [status, setStatus] = useState<"saving" | "draftSaved" | "draftFailed" | null>(null);
    const writes = useRef(Promise.resolve());
    const pending = useRef<Draft | null>(null);
    const timer = useRef<number | undefined>(undefined);

    useEffect(() => {
        let active = true;
        async function load() {
            const local: Draft[] = [];
            try {
                for (const key of Object.keys(localStorage)) if (key.startsWith(prefix)) {
                    local.push(JSON.parse(localStorage.getItem(key)!));
                }
            } catch { if (!owner) setStatus("draftFailed"); }
            if (local.length) setItems(prev => mergeDrafts(local,prev));
            if (!owner) return;
            const {data,error} = await auth.from("journal_drafts").select("id,body,changed_at").eq("user_id",owner)
                .order("changed_at",{ascending:false}).limit(20);
            if (!active) return;
            if (error) setStatus("draftFailed");
            else {
                const rows = mergeDrafts(data as Draft[],local);
                setItems(prev => mergeDrafts(rows,prev));
                loaded(rows);
            }
        }
        void load();
        return () => {active=false;};
    },[owner,prefix]);

    function flush() {
        clearTimeout(timer.current);
        const row = pending.current;
        if (!row || !owner) return;
        pending.current = null;
        writes.current = writes.current.then(async () => {
            const {error} = await auth.from("journal_drafts").upsert({...row,user_id:owner});
            if (error) throw error;
            try {
                const key = prefix + row.id;
                if (JSON.parse(localStorage.getItem(key) ?? "null")?.changed_at === row.changed_at) localStorage.removeItem(key);
            } catch { /* 계정 저장은 완료됐어요. */ }
            if (!pending.current) setStatus("draftSaved");
        }).catch(()=>setStatus("draftFailed"));
    }

    function save(row: Draft) {
        setItems(prev=>mergeDrafts(prev,[row]));
        try {
            localStorage.setItem(prefix + row.id, JSON.stringify(row));
            if (!owner) setStatus("draftSaved");
        } catch { if (!owner) setStatus("draftFailed"); }
        if (!owner) return;
        pending.current = row;
        clearTimeout(timer.current);
        setStatus("saving");
        timer.current = window.setTimeout(flush,750);
    }

    async function discard(id: string) {
        if (pending.current?.id === id) {clearTimeout(timer.current); pending.current=null;}
        try { localStorage.removeItem(prefix + id); } catch { /* 저장소 차단 */ }
        await writes.current;
        if (owner) {
            const {error} = await auth.from("journal_drafts").delete().eq("user_id",owner).eq("id",id);
            if (error) {setStatus("draftFailed");return;}
        }
        setItems(prev => prev.filter(row=>row.id!==id));
        setStatus(null);
    }
    return {items,save,discard,flush,status};
}
