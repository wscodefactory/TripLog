import { useDrafts } from "./useDrafts";
import type { Draft } from "./draft";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Icon } from "../../components/ui/Icons";
import { useLanguage } from "../../i18n/useLanguage";
import { journalTranslations } from "../../i18n/journalTranslations";
import { JournalRouteEditor, SavedJournalRoute } from "./JournalRoute";
import JournalRouteMap, { type VisitStop } from "./JournalRouteMap";
import { trackDistance } from "../routes/walking/walkingGps";
import { formatWalkingDistance } from "../routes/walking/walkingNavigation";
import type { WalkTrackPoint } from "../routes/walking/WalkingJournalContext";
import JournalPhotos from "./JournalPhotos";
import ShareCard from "./ShareCard";
import Costs from "./Costs";
import {sum} from "./sum";
import Stats from "./Stats";
import JournalCalendar from "./JournalCalendar";
import JournalLandscape from "./JournalLandscape";
import "../../style/journal.css";

import { deviceJournalKey, readEntries, type Entry } from "./deviceJournal";
import { GuestImport } from "./GuestImport";

type JournalKey = keyof typeof journalTranslations.ko;
type JournalError = JournalKey | "sessionExpired" | "";

// 서버 메시지는 키로 보관해 이미 표시된 오류도 언어를 바꾸면 함께 갱신해요.
const errorKeys = new Map<string, JournalError>([
    ...Object.entries(journalTranslations.ko).map(([id, text]) => [text, id as JournalKey] as const),
    ["다시 로그인해주세요.", "sessionExpired"],
    ["여행기록을 불러오지 못했어요.", "journalLoadError"],
]);

function journalError(cause: unknown, fallback: JournalKey): JournalError {
    if (cause instanceof DOMException && cause.name === "QuotaExceededError")
        return "journalStorageFull";
    return cause instanceof Error ? (errorKeys.get(cause.message) ?? fallback) : fallback;
}

function formatJournalDate(value: string, language: string) {
    const date = new Date(value + "T00:00:00Z");
    if (!Number.isFinite(date.getTime())) return value;
    return date.toLocaleDateString(language, { dateStyle: "long", timeZone: "UTC" });
}

type JournalProps = {
    owner: string | null;
    initialDraft?: string | null;
    showImport?: boolean;
    token: string;
    incomingTrack?: WalkTrackPoint[];
    onTrackSaved: (track: WalkTrackPoint[]) => void;
};

// export default function Journal({ token }: { token: string }) {
export default function Journal({ owner, initialDraft, token, incomingTrack, onTrackSaved, showImport }: JournalProps) {
    const { language, t } = useLanguage();
    const walkLabel = (points: WalkTrackPoint[]) =>
        t("trackedWalk", { distance: formatWalkingDistance(trackDistance(points)) });
    const [entries, setEntries] = useState<Entry[] | null>(null);
    const [editor, setEditor] = useState<Entry | "new" | null>(null);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [budget,setBudget] = useState<number | null>(null);
    const [costs, setCosts] = useState<number[]>([0,0,0,0]);
    const [photoBusy, setPhotoBusy] = useState(false);
    const [photos, setPhotos] = useState<string[]>();
    const [changedStops, setChangedStops] = useState<VisitStop[] | null>(null);
    const drafts = useDrafts(owner, rows => {
        const draft = rows.find(d=>d.id===initialDraft && d.body.id==="new");
        if (draft && editor === null) openEditor("new",draft.body.date,draft);
    });
    const [draftId,setDraftId] = useState("");
    const [restored,setRestored] = useState<Entry | null>(null);
    const formRef = useRef<HTMLFormElement>(null);
    const [version,touch] = useState(0);
    const writing = editor !== null;
    const editingEntry = editor === "new" ? null : editor;
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [error, setError] = useState<JournalError>("");
    const [loadError, setLoadError] = useState<JournalError>("");
    const [revision, setRevision] = useState(0);
    const [query, setQuery] = useState("");
    const [oldestFirst, setOldestFirst] = useState(false);
    const [newDate, setNewDate] = useState("");
    const [selectedDate, setSelectedDate] = useState("");
    const [calendarOpen, setCalendarOpen] = useState(false);
    const dates = new Set(entries?.map(entry => entry.date));
    const stops = entries?.reduce((total, entry) => total + (entry.walk_points?.length ?? 0), 0) ?? 0;
    const words = query.trim().toLocaleLowerCase(language).split(/\s+/);
    const results = (entries ?? []).filter(entry => {
        if (selectedDate && selectedDate !== entry.date) return false;
        if (!query.trim()) return true;
        const stops = entry.walk_points?.flatMap(stop => [stop.name, stop.address, stop.memo]) ?? [];
        const text = [entry.title, entry.note, entry.date, ...stops].join(" ").toLocaleLowerCase(language);
        return words.every(word => text.includes(word));
    }).sort((a, b) => (oldestFirst ? 1 : -1) * a.date.localeCompare(b.date));

    function openEditor(entry: Entry | "new", dateOverride?: string, draft?: Draft) {
        touch(0);
        setDraftId(draft?.id ?? crypto.randomUUID());
        setRestored(draft?.body ?? null);
        setSelectedId(null);
        setBudget(draft ? draft.body.budget ?? null : entry === "new" ? null : entry.budget ?? null);
        setCosts(entry === "new" ? [0,0,0,0] : entry.costs ?? [0,0,0,0]);
        setPhotos(undefined);
        setChangedStops(null);
        setError("");
        if (entry === "new") {
            const date = new Date(incomingTrack?.[0]?.timestamp ?? Date.now());
            setNewDate(dateOverride ?? date.toLocaleDateString("sv-SE"));
        }
        if (draft) {
            setCosts(draft.body.costs ?? [0,0,0,0]);
            setPhotos(draft.body.photos);
            setChangedStops(draft.body.walk_points ?? null);
        }
        setEditor(entry);
        window.scrollTo(0, 0);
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
                    setLoadError(
                        journalError(err, token ? "journalLoadError" : "journalDeviceReadError"),
                    );
                }
            }
        }

        void loadEntries();
        return () => controller.abort();
    }, [token, revision]);

    const track = restored ? restored.gps_track : incomingTrack;
    const {save:saveDraft} = drafts;
    const lastVersion = useRef("");
    useEffect(() => {
        if (!writing || !version || !formRef.current || lastVersion.current === draftId + version) return;
        lastVersion.current = draftId + version;
        const data = new FormData(formRef.current);
        saveDraft({id:draftId,changed_at:new Date().toISOString(),body:{
            id:editingEntry?.id ?? "new", title:String(data.get("title")), date:String(data.get("date")), note:String(data.get("note")),
            budget, costs, photos, walk_points:changedStops ?? editingEntry?.walk_points, gps_track:editingEntry ? undefined : track,
        }});
    }, [writing,version,draftId,budget,costs,photos,changedStops,editingEntry,track,saveDraft]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving || photoBusy || !event.currentTarget.reportValidity()) return;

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

        const trackToSave = editor === "new" ? track : undefined;

        const changes = {
            title,
            date,
            note,
            budget, costs,
            ...(photos ? {photos} : {}),
            ...(changedStops === null ? {} : { walk_points: changedStops }),
            ...(trackToSave?.length ? { gps_track: trackToSave } : {}),
        };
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
                    if (response.status === 413)
                        throw new Error(
                            "기록이 너무 커요. 메모를 줄이거나 방문 경로를 나눠 저장해 주세요.",
                        );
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
                localStorage.setItem(deviceJournalKey, JSON.stringify(current));
            }

            if (trackToSave?.length) {
                onTrackSaved(trackToSave);
            }

            setEditor(null);
            void drafts.discard(draftId);
            setQuery("");
            setSelectedDate("");
            setRevision(value => value + 1);
        } catch (err) {
            setError(journalError(err, "journalSaveError"));
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete(entry: Entry) {
        if (deletingId !== null || !window.confirm(t("journalDeleteConfirm", { title: entry.title })))
            return;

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
                localStorage.setItem(deviceJournalKey, JSON.stringify(remaining));
            }
            setEntries(current => current?.filter(row => row.id !== entry.id) ?? null);
            setSelectedId(current => (current === entry.id ? null : current));
            if (selectedDate && !entries?.some(row => row.id !== entry.id && row.date === selectedDate)) {
                setSelectedDate("");
            }
            setRevision(value => value + 1);
        } catch (err) {
            setError(journalError(err, "journalDeleteError"));
        } finally {
            setDeletingId(null);
        }
    }

    return (
        <>
            <div className="page-heading journal-heading">
                <JournalLandscape />
                <div>
                    <small className="kicker">{t("journalEyebrow")}</small>
                    <h1>{t("journalTitle")}</h1>
                    {incomingTrack && incomingTrack.length > 0 && (
                        <p>
                            {walkLabel(incomingTrack)} ·{" "}
                            {new Date(incomingTrack[0].timestamp).toLocaleString(language)}
                            {" - "}
                            {new Date(incomingTrack[incomingTrack.length - 1].timestamp).toLocaleString(
                                language,
                            )}
                        </p>
                    )}
                    <p>{t(token ? "journalAccountHint" : "journalDeviceHint")}</p>
                    {!writing && entries && (
                        <button
                            className="primary"
                            disabled={deletingId !== null}
                            onClick={() => openEditor("new")}
                        >
                            <Icon name="plus" size={16} />
                            {t("journalNew")}
                        </button>
                    )}
                </div>
            </div>
            {token && entries && !writing && !loadError && (
                <GuestImport token={token} entries={entries} initiallyOpen={showImport}
                    onImported={added => {
                        setEntries(current => {
                            const rows = current ?? [];
                            return [...added.filter(e => !rows.some(row => row.id === e.id)), ...rows];
                        });
                        setQuery("");
                        setSelectedDate("");
                        setRevision(n => n + 1);
                    }} />
            )}
            {entries && !writing && !loadError && (
                <dl className="journal-stats">
                    <div><dt><Icon name="book" />{t("entryCount")}</dt><dd>{entries.length}</dd></div>
                    <div><dt><Icon name="sun" />{t("travelDays")}</dt><dd>{dates.size}</dd></div>
                    <div><dt><Icon name="pin" />{t("stopCount")}</dt><dd>{stops}</dd></div>
                </dl>
            )}
            {!writing && !loadError && !!entries?.length && <Stats entries={entries} />}
            {entries && !writing && !loadError && entries.some(e => sum(e.costs)) &&
                <p className="trip-tool">{t("allCosts")} · <strong>₩{entries.reduce((total,e) => total + sum(e.costs),0).toLocaleString(language)}</strong></p>}
            {drafts.status && <p role="status">{t(drafts.status)}</p>}
            {!writing && entries && drafts.items.map(row => {
                const target = entries.find(e=>e.id===row.body.id);
                return <div className="trip-row trip-tool" key={row.id}>
                    <strong>{t("draftLabel")} · {row.body.title || row.body.date}</strong>
                    <button onClick={()=>openEditor(target ?? "new",row.body.date,row)}>{t("resumeDraft")}</button>
                    <button onClick={()=>{ if (confirm(t("discardDraft"))) void drafts.discard(row.id); }}>{t("delete")}</button>
                </div>;
            })}
            {writing && (
                <form ref={formRef} onInput={()=>touch(n=>n+1)} className="panel journal-form journal-editor" noValidate onSubmit={handleSubmit}>
                    <h2><Icon name="edit" /> {t(editingEntry ? "edit" : "journalNew")}</h2>
                    <label>
                        {t("journalDate")}
                        <input required name="date" type="date" defaultValue={restored?.date ?? editingEntry?.date ?? newDate} />
                    </label>
                    <label>
                        {t("journalEntryTitle")}
                        <input
                            required
                            name="title"
                            maxLength={100}
                            defaultValue={restored?.title ?? editingEntry?.title}
                            placeholder={t("journalTitleHint")}
                        />
                    </label>
                    <label>
                        {t("journalNote")}
                        <textarea required name="note" rows={4} defaultValue={restored?.note ?? editingEntry?.note} />
                    </label>
                    <Costs values={costs} onChange={setCosts} budget={budget} setBudget={setBudget} />
                    <JournalPhotos id={token && !restored?.photos ? editingEntry?.id : undefined} initial={restored?.photos ?? editingEntry?.photos}
                        onBusy={setPhotoBusy} onChange={next=>{setPhotos(next); touch(n=>n+1);}} disabled={saving || photoBusy} />
                    <JournalRouteEditor
                        initialStops={restored?.walk_points ?? editingEntry?.walk_points ?? []}
                        onChange={next=>{setChangedStops(next); touch(n=>n+1);}}
                        disabled={saving || photoBusy}
                    />
                    <div>
                        <button type="submit" className="primary" disabled={saving || photoBusy}>
                            {t(saving ? "saving" : editingEntry ? "journalSaveChanges" : "journalSave")}
                        </button>{" "}
                        <button
                            type="button"
                            disabled={saving || photoBusy}
                            onClick={() => {
                                drafts.flush();
                                setEditor(null);
                                setError("");
                            }}
                        >
                            {t("cancel")}
                        </button>
                    </div>
                </form>
            )}
            {!writing && !loadError && entries && (
                <button className="calendar-toggle" aria-expanded={calendarOpen}
                    onClick={() => setCalendarOpen(open => !open)}>
                    <Icon name="book" size={17} /> {t("travelCalendar")}
                    <Icon name="chevron" size={15} />
                </button>
            )}
            <div className="journal-layout" data-calendar={calendarOpen}>
                {!writing && !loadError && entries && (
                    <JournalCalendar dates={dates} selected={selectedDate} busy={deletingId !== null}
                        onFilter={date => {
                            setSelectedDate(date);
                            if (date) setCalendarOpen(false);
                            setQuery("");
                            setSelectedId(null);
                        }} onWrite={date => openEditor("new", date)} />
                )}
                <div className="journal-feed">
                    {selectedDate && !writing && (
                        <button className="pill date-filter" onClick={() => setSelectedDate("")}>
                            {formatJournalDate(selectedDate, language)}
                            <Icon name="close" size={15} /> {t("allDates")}
                        </button>
                    )}
                    {!writing && !loadError && entries && entries.length > 0 && (
                        <div className="journal-tools">
                            <label>
                                <Icon name="search" size={18} />
                                <input type="search" aria-label={t("journalSearch")} placeholder={t("journalSearchHint")}
                                    value={query} onChange={event => setQuery(event.target.value)} />
                            </label>
                            <span role="status">{results.length} / {entries.length}</span>
                            <select aria-label={t("journalOrder")} value={oldestFirst ? "old" : "new"}
                                onChange={event => setOldestFirst(event.target.value === "old")}>
                                <option value="new">{t("newestFirst")}</option>
                                <option value="old">{t("oldestFirst")}</option>
                            </select>
                        </div>
                    )}
                    {error && <p role="alert">{t(error)}</p>}
                    {loadError ? (
                        <p role="alert">
                            {t(loadError)}{" "}
                            <button type="button" onClick={() => setRevision(value => value + 1)}>
                                {t("retry")}
                            </button>
                        </p>
                    ) : entries === null ? (
                        <p role="status">{t("journalLoading")}</p>
                    ) : !writing && entries.length && !results.length ? (
                        <div className="empty">
                            <Icon name="search" />
                            <h2>{t("noEntriesFound")}</h2>
                            <button className="pill" onClick={() => { setQuery(""); setSelectedDate(""); }}>{t("resetFilters")}</button>
                        </div>
                    ) : writing ? null : entries.length ? (
                        results.map(entry => (
                            <article key={entry.id} className="panel journal-entry">
                                <small>
                                    <Icon name="book" size={16} />
                                    <time dateTime={entry.date}>{formatJournalDate(entry.date, language)}</time>
                                    {!!entry.gps_track?.length && <span>{walkLabel(entry.gps_track)}</span>}
                                    {!!entry.walk_points?.length && <span><Icon name="pin" size={13} /> {entry.walk_points.length}</span>}
                                </small>
                                <h2>
                                    <button
                                        type="button"
                                        className="journal-card-select"
                                        aria-expanded={selectedId === entry.id}
                                        aria-controls={`route-${entry.id}`}
                                        onClick={() =>
                                            setSelectedId(current =>
                                                current === entry.id ? null : entry.id,
                                            )
                                        }
                                    >
                                        {entry.title}
                                        <Icon name="chevron" size={18} />
                                    </button>
                                </h2>
                                <p>{entry.note}</p>
                                {(entry.budget!=null || !!sum(entry.costs)) && <Costs values={entry.costs ?? [0,0,0,0]} budget={entry.budget} />}
                                <div
                                    id={`route-${entry.id}`}
                                    hidden={selectedId !== entry.id}
                                    className="journal-route-detail"
                                >
                                    {selectedId === entry.id && (
                                        // <SavedJournalRoute stops={entry.walk_points ?? []} />
                                        <>
                                            <JournalPhotos id={token ? entry.id : undefined} initial={entry.photos} />
                                            {entry.gps_track && entry.gps_track.length > 0 && (
                                                <section className="journal-saved-route">
                                                    <h3>{walkLabel(entry.gps_track)}</h3>
                                                    <JournalRouteMap stops={entry.gps_track} isGpsTrack />
                                                </section>
                                            )}

                                            {(Boolean(entry.walk_points?.length) ||
                                                !entry.gps_track?.length) && (
                                                <SavedJournalRoute stops={entry.walk_points ?? []} />
                                            )}
                                        </>
                                    )}
                                </div>
                                <ShareCard entry={entry} />
                                <div className="journal-card-actions">
                                    <button
                                        type="button"
                                        className="pill"
                                        disabled={deletingId !== null}
                                        onClick={() => openEditor(entry)}
                                    >
                                        <Icon name="edit" size={14} />{t("edit")}
                                    </button>{" "}
                                    <button
                                        type="button"
                                        className="pill"
                                        disabled={deletingId !== null}
                                        onClick={() => handleDelete(entry)}
                                    >
                                        <Icon name="trash" size={14} />{t(deletingId === entry.id ? "deleting" : "delete")}
                                    </button>
                                </div>
                            </article>
                        ))
                    ) : (
                        <div className="empty journal-welcome">
                            <Icon name="book" size={38} />
                            <h2>{t("journalEmpty")}</h2>
                            <p>{t("journalEmptyHint")}</p>
                            <a className="pill" href="#places">
                                <Icon name="compass" size={16} />{t("catalogTitle")}
                            </a>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
