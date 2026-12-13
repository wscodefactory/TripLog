import { useEffect, useState } from "react";
import type { Language } from "./translations";

type CatalogText = {
    name: string;
    description: string | null;
    address?: string | null;
    opening_hours?: string | null;
    closed_days?: string | null;
};
type Row = CatalogText & { id: number };
type Translation = { id: number; source: CatalogText; text: CatalogText };

export function useCatalogText(endpoint: string, rows: Row[], language: Language) {
    const [revision, setRevision] = useState(0);
    const [result, setResult] = useState<{
        key: string; translations: Map<number, Translation>; incomplete: boolean; loading: boolean;
    }>();
    // Include the source text so an edited entry gets a fresh translation.
    const signature = language === "ko" ? "[]" : JSON.stringify(rows.map(row =>
        [row.id, row.name, row.address, row.description, row.opening_hours, row.closed_days]));
    const key = JSON.stringify([endpoint, language, signature, revision]);
    useEffect(() => {
        const entries: [number, ...unknown[]][] = JSON.parse(signature);
        if (!entries.length) return;
        const controller = new AbortController();
        async function load() {
            const translations = new Map<number, Translation>();
            let incomplete = false;
            for (let i = 0; i < entries.length; i += 12) {
                const ids = entries.slice(i, i + 12).map(([id]) => id);
                try {
                    const response = await fetch(`${endpoint}?lang=${language}&ids=${ids.join(",")}`, { signal: controller.signal });
                    if (!response.ok) throw new Error();
                    const batch: Translation[] = await response.json();
                    if (controller.signal.aborted) return;
                    for (const item of batch) if (item.text && item.source) translations.set(item.id, item);
                    incomplete ||= ids.some(id => !translations.has(id));
                    const loading = batch.length > 0 && i + ids.length < entries.length;
                    setResult({ key, translations: new Map(translations), incomplete, loading });
                    if (!loading) return;
                } catch {
                    if (!controller.signal.aborted) setResult({ key, translations, incomplete: true, loading: false });
                    return;
                }
            }
        }
        void load();
        return () => controller.abort();
    }, [endpoint, language, signature, key]);

    function display<T extends Row>(row: T): T {
        const item = result?.key === key ? result.translations.get(row.id) : undefined;
        if (!item || item.source.name !== row.name || item.source.address !== row.address
            || item.source.description !== row.description
            || item.source.opening_hours !== row.opening_hours
            || item.source.closed_days !== row.closed_days) return row;
        return { ...row, ...item.text };
    }
    const current = result?.key === key ? result : undefined;
    return {
        display,
        loading: language !== "ko" && rows.length > 0 && (current?.loading ?? true),
        incomplete: current?.incomplete,
        retry: () => setRevision(n => n + 1),
    };
}
