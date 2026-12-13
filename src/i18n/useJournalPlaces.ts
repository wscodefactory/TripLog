import { useEffect, useState } from "react";
import type { Language } from "./translations";

type Place = { name?: string; address?: string; customName?: boolean };
type Label = { name: string; address: string };
const cache = new Map<string, Label>();

function labelSource(place: Place): Label {
    return { name: place.customName ? "" : place.name ?? "", address: place.address ?? "" };
}

function cacheKey(language: Language, label: Label) {
    return JSON.stringify([language, label.name, label.address]);
}

export function useJournalPlaces(places: Place[], language: Language) {
    const [revision, setRevision] = useState(0);
    const [failed, setFailed] = useState<string>();
    const [, refresh] = useState(0);
    const signature = language === "ko" ? "[]" : JSON.stringify(places.map(labelSource)
        .filter(label => label.name || label.address));
    const requestKey = JSON.stringify([language, signature, revision]);

    useEffect(() => {
        const labels: Label[] = JSON.parse(signature);
        const unique = new Map(labels.map(label => [cacheKey(language, label), label]));
        const missing = [...unique].filter(([key]) => !cache.has(key));
        const controller = new AbortController();
        async function load() {
            for (let i = 0; i < missing.length; i += 15) {
                const batch = missing.slice(i, i + 15);
                try {
                    const res = await fetch("/api/translate/places", {
                        method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal,
                        body: JSON.stringify({ target: language, places: batch.map(([, label]) => label) }),
                    });
                    if (!res.ok) throw new Error();
                    const rows: (Label & { id: number })[] = await res.json();
                    if (controller.signal.aborted) return;
                    for (const { id, name, address } of rows) {
                        cache.set(batch[id][0], { name, address });
                        if (cache.size > 4000) cache.delete(cache.keys().next().value!);
                    }
                    refresh(value => value + 1);
                    if (rows.length < batch.length) setFailed(requestKey);
                } catch {
                    if (!controller.signal.aborted) setFailed(requestKey);
                    return;
                }
            }
        }
        void load();
        return () => controller.abort();
    }, [language, signature, requestKey]);

    function display(place: Place): Label {
        const translated = language === "ko" ? undefined : cache.get(cacheKey(language, labelSource(place)));
        return { name: translated?.name || place.name || "", address: translated?.address || place.address || "" };
    }
    return { display, incomplete: failed === requestKey, retry: () => setRevision(value => value + 1) };
}
