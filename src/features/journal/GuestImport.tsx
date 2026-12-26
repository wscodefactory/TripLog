import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../../i18n/useLanguage";
import { auth } from "../auth/useAdminSession";
import { importPayload, readEntries, remainingEntries, type Entry } from "./deviceJournal";

function localEntries() {
    try { return readEntries(); }
    catch { return null; }
}

export function GuestImportNotice({userId}: {userId: string}) {
    const { t } = useLanguage();
    const [count, setCount] = useState(0);
    useEffect(() => {
        const local = localEntries();
        if (!local?.length) return;
        const controller = new AbortController();
        // 확인 전에는 기기의 기록이나 식별자를 서버로 전송하지 않아요.
        void auth.from("journal_entries").select("guest_source_id")
            .eq("user_id", userId).not("guest_source_id", "is", null)
            .abortSignal(controller.signal).then(({data, error}) => {
                if (!controller.signal.aborted && !error) {
                    setCount(remainingEntries(local, data.map(row => row.guest_source_id)).length);
                }
            });
        return () => controller.abort();
    }, [userId]);
    if (!count) return null;
    return <div className="trip-tool trip-row guest-notice">
        <strong>{t("guestAvailable", {count})}</strong>
        <a className="pill" href="#journal?import=1">{t("guestReview")}</a>
    </div>;
}

type Props = {
    token: string;
    entries: Entry[];
    initiallyOpen?: boolean;
    onImported: (entries: Entry[]) => void;
};

export function GuestImport({ token, entries, initiallyOpen, onImported }: Props) {
    const { t } = useLanguage();
    const [local] = useState(localEntries);
    const [selected, setSelected] = useState<string[]>([]);
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<{done: number; failed: number}>();
    const [expanded, setExpanded] = useState(!!initiallyOpen);
    const active = useRef<AbortController | null>(null);
    useEffect(() => () => active.current?.abort(), []);
    if (!local) return <p role="alert">{t("journalDeviceReadError")}</p>;
    const options = remainingEntries(local, entries.map(e => e.guest_source_id));
    const chosen = options.filter(e => selected.includes(e.id));
    if (!options.length && !result) return null;

    async function copyEntries() {
        if (!chosen.length || active.current) return;
        const controller = new AbortController();
        active.current = controller;
        setBusy(true);
        setResult(undefined);
        const added: Entry[] = [];
        const failures: string[] = [];
        // 사진을 포함한 각 기록을 별도 요청으로 보내고 실패한 항목만 다시 선택해 둬요.
        for (const item of chosen) {
            if (controller.signal.aborted) return;
            try {
                const response = await fetch("/api/journal", {
                    method: "POST",
                    headers: {Authorization: "Bearer " + token, "Content-Type": "application/json"},
                    body: JSON.stringify(importPayload(item)),
                    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]),
                });
                if (!response.ok) throw new Error();
                const entry: Entry = await response.json();
                if (!entry.id || entry.guest_source_id !== item.id) throw new Error();
                added.push(entry);
            } catch {
                failures.push(item.id);
            }
        }
        if (controller.signal.aborted) return;
        active.current = null;
        setSelected(failures);
        setResult({done: added.length, failed: failures.length});
        setBusy(false);
        if (added.length) onImported(added);
    }

    return <section className="trip-tool guest-import">
        {result && <div role="status">
            {result.done > 0 && <p>{t("guestCopied", {count: result.done})}</p>}
            {result.failed > 0 && <p>{t("guestFailed", {count: result.failed})}</p>}
        </div>}
        {options.length > 0 && <>
            <button className="guest-toggle" aria-expanded={expanded}
                onClick={() => setExpanded(value => !value)}>
                {t("guestImport")} · {options.length} {expanded ? "−" : "+"}
            </button>
            {expanded && <>
                <p>{t("guestCopyHint")}</p>
                <div className="guest-options">
                    {options.map(entry => <label key={entry.id}>
                        <input type="checkbox" checked={selected.includes(entry.id)} disabled={busy}
                            onChange={e => setSelected(e.target.checked
                                ? [...selected, entry.id] : selected.filter(id => id !== entry.id))} />
                        <span><strong>{entry.title}</strong><br/>
                            <small>{entry.date} · {t("guestPhotoCount", {count:entry.photos?.length ?? 0})}
                                {!!entry.gps_track?.length && " · GPS"}</small>
                        </span>
                    </label>)}
                </div>
                <div className="trip-row">
                    <button disabled={busy} onClick={() =>
                        setSelected(chosen.length === options.length ? [] : options.map(item => item.id))}>
                        {t(chosen.length === options.length ? "guestDeselect" : "guestSelect")}
                    </button>
                    <button className="guest-copy" disabled={!chosen.length || busy} onClick={copyEntries}>
                        {busy ? t("saving") : t("guestCopy", {count:chosen.length})}
                    </button>
                </div>
            </>}
        </>}
    </section>;
}
