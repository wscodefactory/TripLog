import type { RouteTextKey } from "../../i18n/routeTranslations";
import { useLanguage } from "../../i18n/useLanguage";
import { useJournalPlaces } from "../../i18n/useJournalPlaces";
import { useEffect, useId, useRef, useState } from "react";
import PlaceSearchInput from "../../components/place/PlaceSearchInput";
import type { RouteMatch } from "../../../shared/routePoints";
import { searchRoutePoints } from "./searchRoutePoints";
import { pointKey } from "./recentRoutePoints";
import RoutePointPicker from "./RoutePointPicker";
import { locateStart } from "./walking/walkingGps";
import { Icon } from "../../components/ui/Icons";

import type { BusinessHours } from "../restaurants/Restaurant";

export type RoutePoint = {
    businessHours?: BusinessHours | null;
    name: string;
    address?: string;
    category?: string;
    kind?: "place" | "address" | "pin";
    building?: string;
    road?: string;
    lot?: string;
    walkingEntrance?: boolean;
    osmNodeId?: string;
    isCurrentLocation?: boolean;
    accuracy?: number;
    latitude: number;
    longitude: number;
};

type PointHistory = {
    recent: RoutePoint[];
    remember: (point: RoutePoint) => void;
    remove: (point?: RoutePoint) => void;
};

type SearchFieldProps = {
    label: string;
    placeholder: string;
    initialPoint: RoutePoint | null;
    endpoint?: "start" | "end";
    appendStops?: boolean;
    history?: PointHistory;
    otherPoint?: RoutePoint | null;
    onSelect: (point: RoutePoint | null) => void;
};

export default function RoutePointSearch({
    label,
    placeholder,
    initialPoint,
    endpoint,
    appendStops = false,
    history,
    otherPoint,
    onSelect,
}: SearchFieldProps) {
    const { t, language } = useLanguage();
    const [keyword, setKeyword] = useState(initialPoint?.name ?? "");
    const [results, setResults] = useState<RouteMatch[]>([]);
    const [picking, setPicking] = useState(false);
    const [showRecent, setShowRecent] = useState(false);
    const [active, setActive] = useState(-1);
    const composing = useRef(false);
    const timer = useRef<number | undefined>(undefined);
    const listId = useId();
    const root = useRef<HTMLDivElement>(null);
    const placeText = useJournalPlaces(results, appendStops ? language : "ko");
    const pending = useRef<AbortController | null>(null);
    const [message, setMessage] = useState<RouteTextKey | "">("");
    const displayKeyword = initialPoint?.isCurrentLocation ? t("currentLocation") : keyword;
    const requestId = useRef(0);
    const cancelLocation = useRef<(() => void) | null>(null);

    useEffect(() => {
        return () => {
            // 교환하기 전 검색창에서 요청한 위치는 뒤늦게 도착해도 적용하지 않아요.
            window.clearTimeout(timer.current);
            cancelLocation.current?.();
            requestId.current += 1;
            pending.current?.abort();
        };
    }, []);

    useEffect(() => {
        if (appendStops || !root.current?.contains(document.activeElement)) return;
        const top = root.current.querySelector(showRecent ? ".route-recent > div" : "[role=option]");
        top?.scrollIntoView({ block: "nearest" });
    }, [showRecent, results, appendStops]);

    function dismiss() {
        window.clearTimeout(timer.current);
        cancelLocation.current?.();
        pending.current?.abort();
        requestId.current += 1;
        setActive(-1);
        setResults([]);
        setShowRecent(false);
        setMessage("");
    }

    function schedule(value: string) {
        window.clearTimeout(timer.current);
        if (!appendStops && !composing.current && value.trim().length >= 2) {
            timer.current = window.setTimeout(() => void handleSearch(value), 350);
        }
    }

    function handleChange(value: string) {
        dismiss();
        setKeyword(value);
        if (!appendStops) onSelect(null);
        schedule(value);
    }

    async function handleSearch(value = displayKeyword) {
        const query = value.trim();
        if (!query || composing.current) return;
        dismiss();
        const id = requestId.current;
        const controller = new AbortController();
        pending.current = controller;
        setMessage("searchingPlaces");
        try {
            const matches = await searchRoutePoints(query, controller.signal);
            if (id !== requestId.current) return;
            setResults(matches);
            setMessage(matches.length ? "selectSearchResult" : "noSearchResults");
        } catch {
            if (id === requestId.current) setMessage("placeSearchUnavailable");
        }
    }

    function selectPoint(point: RoutePoint) {
        dismiss();
        setPicking(false);
        history?.remember(point);
        setKeyword(appendStops ? "" : point.name);
        onSelect(point);
    }

    function handleCurrentLocation() {
        dismiss();
        const id = requestId.current;

        if (!navigator.geolocation) {
            setMessage("noGeolocation");
            return;
        }

        setMessage("locatingYou");
        cancelLocation.current = locateStart(
            ({ coords }) => {
                // 기다리는 동안 직접 선택한 출발지를 우선해요.
                if (id !== requestId.current) return;
                selectPoint({
                    name: "현재 위치",
                    isCurrentLocation: true,
                    accuracy: Math.ceil(coords.accuracy),
                    latitude: coords.latitude,
                    longitude: coords.longitude,
                });
            },
            reason => {
                if (id === requestId.current) setMessage(reason);
            },
        );
    }

    const fields = (
        <>
            {appendStops ? (
                <PlaceSearchInput label={label} placeholder={placeholder} value={displayKeyword} onChange={handleChange} />
            ) : (
                <label>
                    {label}
                    <input type="search" role="combobox" autoComplete="off" maxLength={100}
                        placeholder={placeholder} value={displayKeyword}
                        aria-autocomplete="list" aria-expanded={results.length > 0}
                        aria-controls={results.length ? listId : undefined}
                        aria-activedescendant={active >= 0 ? listId + "-" + active : undefined}
                        onChange={event => handleChange(event.target.value)}
                        onCompositionStart={() => { composing.current = true; window.clearTimeout(timer.current); }}
                        onCompositionEnd={event => { composing.current = false; schedule(event.currentTarget.value); }}
                        onKeyDown={event => {
                            if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
                            if (event.key === "Escape") {
                                event.preventDefault();
                                dismiss();
                            }
                            if (!results.length) return;
                            if (event.key === "Enter" && active >= 0) {
                                event.preventDefault();
                                selectPoint(results[active]);
                            }
                            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                                event.preventDefault();
                                const next = event.key === "ArrowDown" ? (active + 1) % results.length :
                                    active <= 0 ? results.length - 1 : active - 1;
                                setActive(next);
                                document.getElementById(listId + "-" + next)?.scrollIntoView({ block: "nearest" });
                            }
                        }} />
                </label>
            )}
            <button
                type={appendStops ? "button" : "submit"}
                onClick={appendStops ? () => void handleSearch() : undefined}
                disabled={!displayKeyword.trim()}
            >
                {!appendStops && <Icon name="search" size={16} />}
                {t("searchButton")}
            </button>
        </>
    );

    return (
        <div ref={root} className={appendStops ? undefined : "route-endpoint"} data-selected={!!initialPoint}>
            {appendStops ? (
                <div
                    className="journal-place-search"
                    onKeyDown={event => {
                        if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement))
                            return;
                        if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)
                            return;
                        event.preventDefault();
                        handleSearch();
                    }}
                >
                    {fields}
                </div>
            ) : (
                <form
                    onSubmit={event => {
                        event.preventDefault();
                        handleSearch();
                    }}
                >
                    {fields}
                </form>
            )}

            {!appendStops && (
                <div className="endpoint-tools">
                    {endpoint === "start" && (
                        <button type="button" className="locate-button" onClick={handleCurrentLocation}
                            aria-label={t("startHere")}>
                            <Icon name="compass" size={15} /> {t("currentLocation")}
                        </button>
                    )}
                    {endpoint && typeof kakao !== "undefined" && kakao.maps && (
                        <button type="button" onClick={() => { dismiss(); setPicking(true); }}
                            aria-label={t("pickRoutePoint", { field: label })}>
                            <Icon name="map" size={15} /> {t("pickMap")}
                        </button>
                    )}
                    {!!history?.recent.length && (
                        <button type="button" aria-expanded={showRecent} onClick={() => {
                            dismiss();
                            setShowRecent(!showRecent);
                        }}>
                            <Icon name="clock" size={15} /> {t("recentRoutePoints")}
                        </button>
                    )}
                </div>
            )}
            {picking && endpoint && <RoutePointPicker label={label} endpoint={endpoint}
                initialPoint={initialPoint} otherPoint={otherPoint ?? null}
                onCancel={() => setPicking(false)} onPick={selectPoint} />}
            {history && showRecent && history.recent.length > 0 && (
                <section className="route-recent">
                    <header>
                        <strong>{t("recentRoutePoints")}</strong>
                        <button type="button" onClick={() => { history.remove(); dismiss(); }}>{t("clearQueries")}</button>
                    </header>
                    {history.recent.map(point => (
                        <div key={pointKey(point)}>
                            <button type="button" onClick={() => selectPoint(point)}>
                                <Icon name={point.kind === "pin" ? "pin" : "clock"} size={15} />
                                <span>{point.name}{point.address && point.name !== point.address &&
                                    <small>{point.address}</small>}</span>
                            </button>
                            <button type="button" aria-label={t("removeQuery", { query: point.name })}
                                onClick={() => {
                                    history.remove(point);
                                    if (history.recent.length === 1) dismiss();
                                }}>
                                <Icon name="close" size={16} />
                            </button>
                        </div>
                    ))}
                </section>
            )}
            <p role="status">{message ? t(message) : initialPoint?.accuracy != null &&
                t("gpsAccuracy", { n: initialPoint.accuracy })}{!appendStops && results.length > 0 &&
                    <button type="button" className="collapse-matches" aria-label={t("collapseMatches")} onClick={dismiss}>
                        <Icon name="close" size={15} />
                    </button>}</p>

            {results.length > 0 && (
                <div
                    className="route-place-results"
                    id={listId}
                    role={appendStops ? "group" : "listbox"}
                    aria-label={t("resultsForField", { field: label })}
                >
                    {results.map(({ id, ...point }, index) => {
                        const { name, address } = placeText.display(point);
                        return (
                            <button key={id} type="button" id={listId + "-" + index}
                                role={appendStops ? undefined : "option"}
                                aria-selected={appendStops ? undefined : active === index}
                                onClick={() => selectPoint(point)}>
                                {appendStops ? <Icon name="pin" size={16} /> :
                                    <span className="match-badge" data-kind={point.kind}>
                                        {t(point.kind === "address" ? "addressMatch" : "placeMatch")}
                                    </span>}
                                <span>
                                    <strong>{name}</strong>
                                    {appendStops ? address && address !== name && <small>{address}</small> : <>
                                        {point.building && <small>{point.building}</small>}
                                        {point.road && point.road !== name && <small>{t("roadLabel")} {point.road}</small>}
                                        {point.lot && point.lot !== name && <small>{t("lotLabel")} {point.lot}</small>}
                                    </>}
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}
            {placeText.incomplete && (
                <p role="status">
                    {t("catalogTranslationFallback")}{" "}
                    <button type="button" onClick={placeText.retry}>
                        {t("retry")}
                    </button>
                </p>
            )}
        </div>
    );
}
