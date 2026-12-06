import { useEffect, useState, type FormEvent } from "react";
import { Icon } from "./Icons";
import { useLanguage } from "../../i18n/LanguageProvider";
import { journalTranslations } from "../../i18n/journalTranslations";
import { JournalRouteEditor, SavedJournalRoute } from "./JournalRoute";
import type { VisitStop } from "./JournalRouteMap";

type Entry = { id: string; title: string; date: string; note: string; walk_points?: VisitStop[] };

const key = "triplog-device-journal";
type JournalKey = keyof typeof journalTranslations.ko;
type JournalError = JournalKey | "sessionExpired" | "";

// 서버 메시지는 키로 보관해 이미 표시된 오류도 언어를 바꾸면 함께 갱신해요.
const errorKeys = new Map<string, JournalError>([
    ...Object.entries(journalTranslations.ko).map(([id, text]) => [text, id as JournalKey] as const),
    ["다시 로그인해주세요.", "sessionExpired"],
    ["여행기록을 불러오지 못했어요.", "journalLoadError"],
]);

function journalError(cause: unknown, fallback: JournalKey): JournalError {
    if (cause instanceof DOMException && cause.name === "QuotaExceededError") return "journalStorageFull";
    return cause instanceof Error ? errorKeys.get(cause.message) ?? fallback : fallback;
}

function readEntries(): Entry[] {
    const rows: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(rows)) throw new Error("이 브라우저의 여행 기록을 읽지 못했어요.");
    return rows.filter((entry): entry is Entry => entry && ["id", "title", "date", "note"].every(field => typeof entry[field] === "string"));
}

function formatJournalDate(value: string, language: string) {
    const date = new Date(value + "T00:00:00Z");
    if (!Number.isFinite(date.getTime())) return value;
    return date.toLocaleDateString(language, { dateStyle: "long", timeZone: "UTC" });
}

export default function Journal({ token }: { token: string }) {
    const { language, t } = useLanguage();
    const [entries, setEntries] = useState<Entry[] | null>(null);
    const [editor, setEditor] = useState<Entry | "new" | null>(null);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [changedStops, setChangedStops] = useState<VisitStop[] | null>(null);
    const writing = editor !== null;
    const editingEntry = editor === "new" ? null : editor;
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [error, setError] = useState<JournalError>("");
    const [loadError, setLoadError] = useState<JournalError>("");
    const [revision, setRevision] = useState(0);

    function openEditor(entry: Entry | "new") {
        setSelectedId(null);
        setChangedStops(null);
        setError("");
        setEditor(entry);
    }
    
    useEffect(() => {
        const controller = new AbortController();

        async function loadEntries() {
            setLoadError("");
            try {
                if (!token) {
                    setEntries(readEntries());
                    return;
                }

                const response = await fetch("/api/journal", {
                    headers: { Authorization: `Bearer ${token}` },
                    signal: controller.signal,
                });
                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message ?? "저장한 기록을 불러오지 못했어요.");
                }
                if (!controller.signal.aborted) {
                    setEntries(result);
                }
            } catch (err) {
                if (!controller.signal.aborted) {
                    setLoadError(journalError(err, token ? "journalLoadError" : "journalDeviceReadError"));
                }
            }

        }

        void loadEntries();
        return () => controller.abort();
    }, [token, revision]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving) return;

        const form = new FormData(event.currentTarget);
        const title = String(form.get("title") ?? "").trim();
        const date = String(form.get("date") ?? "").trim();
        const note = String(form.get("note") ?? "").trim();
        
        if (!title || !date || !note) {
            setError("journalRequired");
            event.currentTarget.querySelector<HTMLElement>(":invalid")?.focus();
            return;
        }

        setSaving(true);
        setError("");

        const changes = { title, date, note, ...(changedStops === null ? {} : { walk_points: changedStops }) };
        try {
            if (token) {
                const url = editingEntry ? `/api/journal/${editingEntry.id}` : "/api/journal";
                const response = await fetch(url, {
                    method: editingEntry ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(changes),
                });

                if (!response.ok) {
                    if (response.status === 413) throw new Error("기록이 너무 커요. 메모를 줄이거나 방문 경로를 나눠 저장해 주세요.");
                    const result = await response.json();
                    throw new Error(result.message ?? "기록을 저장하지 못했어요.");
                }
            } else {
                const current = readEntries();
                if (editingEntry) {
                    const index = current.findIndex(row => row.id === editingEntry.id);
                    if (index === -1) throw new Error("수정할 여행 기록을 찾지 못했어요.");
                    current[index] = { ...current[index], ...changes };
                } else {
                    current.unshift({ id: crypto.randomUUID(), walk_points: [], ...changes });
                }
                localStorage.setItem(key, JSON.stringify(current));
            }

            setEditor(null);
            setRevision(value => value + 1);
        } catch (err) {
            setError(journalError(err, "journalSaveError"));
        } finally {
            setSaving(false);
        }   
    }

    async function handleDelete(entry: Entry) {
        if (deletingId !== null || !window.confirm(t("journalDeleteConfirm", { title: entry.title }))) return;

        setDeletingId(entry.id);
        setError("");
        try {
            if (token) {
                const response = await fetch(`/api/journal/${entry.id}`, {
                    method: "DELETE",
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!response.ok) {
                    if (response.status === 404) setRevision(value => value + 1);
                    const result = await response.json();
                    throw new Error(result.message ?? "여행 기록을 삭제하지 못했어요.");
                }
            } else {
                const remaining = readEntries().filter(row => row.id !== entry.id);
                localStorage.setItem(key, JSON.stringify(remaining));
            }
            setEntries(current => current?.filter(row => row.id !== entry.id) ?? null);
            setSelectedId(current => current === entry.id ? null : current);
            setRevision(value => value + 1);
        } catch (err) {
            setError(journalError(err, "journalDeleteError"));
        } finally {
            setDeletingId(null);
        }
    }

    return <>
        <div className="section-title page-heading"><div>
            <small className="kicker">{t("journalEyebrow")}</small>
            <h1>{t("journalTitle")}</h1>
            <p>{t(token ? "journalAccountHint" : "journalDeviceHint")}</p>
            </div>
            {!writing && entries && <button className="primary" disabled={deletingId !== null} onClick={() => openEditor("new")}><Icon name="plus" size={16}/>{t("journalNew")}</button>}</div>
        {writing && <form className="panel journal-form" noValidate onSubmit={handleSubmit}>
            <label>{t("journalDate")}<input required name="date" type="date" defaultValue={editingEntry?.date}/></label>
            <label>{t("journalEntryTitle")}<input required name="title" maxLength={100} defaultValue={editingEntry?.title} placeholder={t("journalTitleHint")}/></label>
            <label>{t("journalNote")}<textarea required name="note" rows={4} defaultValue={editingEntry?.note}/></label>
            <JournalRouteEditor initialStops={editingEntry?.walk_points ?? []} onChange={setChangedStops} disabled={saving}/>
            <div>
                <button type="submit" className="primary" disabled={saving}>{t(saving ? "saving" : editingEntry ? "journalSaveChanges" : "journalSave")}</button>
                {" "}<button type="button" disabled={saving} onClick={() => { setEditor(null); setError(""); }}>{t("cancel")}</button>
            </div>
        </form>}
        {error && <p role="alert">{t(error)}</p>}
        {loadError ? <p role="alert">{t(loadError)} <button type="button" onClick={() => setRevision(value => value + 1)}>{t("retry")}</button></p> :
            entries === null ? <p role="status">{t("journalLoading")}</p> :
            entries.length ? entries.map(entry => <article key={entry.id} className="panel journal-entry">
                <small><time dateTime={entry.date}>{formatJournalDate(entry.date, language)}</time></small>
                <h2>{writing ? entry.title : <button type="button" className="journal-card-select"
                    aria-expanded={selectedId === entry.id} aria-controls={`route-${entry.id}`}
                    onClick={() => setSelectedId(current => current === entry.id ? null : entry.id)}>
                    {entry.title}
                </button>}</h2>
                <p>{entry.note}</p>
                {!writing && <div id={`route-${entry.id}`} hidden={selectedId !== entry.id} className="journal-route-detail">
                    {selectedId === entry.id && <SavedJournalRoute stops={entry.walk_points ?? []}/>}
                </div>}
                {!writing && <div className="journal-card-actions">
                    <button type="button" className="pill" disabled={deletingId !== null} onClick={() => openEditor(entry)}>{t("edit")}</button>
                    {" "}<button type="button" className="pill" disabled={deletingId !== null} onClick={() => handleDelete(entry)}>
                        {t(deletingId === entry.id ? "deleting" : "delete")}
                    </button>
                </div>}
            </article>) :
            !writing && <div className="empty"><Icon name="book" size={32}/><h2>{t("journalEmpty")}</h2><p>{t("journalEmptyHint")}</p></div>}
    </>;
}
