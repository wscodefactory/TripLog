import { useEffect, useId, useState, type FormEvent } from "react";
import { coverPhoto } from "../../utils/place/placePhoto";
import { getBusinessStatus } from "../restaurants/hours/getBusinessStatus";
import { useLanguage } from "../../i18n/useLanguage";
import { filterOptionLabel } from "../../i18n/filterOptionLabels";
import { Icon } from "../../components/ui/Icons";
import { catalogLink, placeKey, type CatalogPlace, type ListOptions } from "./catalog";
import { matchesPlaceSearch } from "../../utils/place/matchesPlaceSearch";
import { HistoryNotice } from "../history/SearchHistoryProvider";
import { useSearchHistory } from "../history/useSearchHistory";

type SearchProps = {
    places: CatalogPlace[];
    kind?: string;
    query?: string;
    region?: string;
    category?: string;
    options?: ListOptions;
};

export function SearchBar({
    places, kind = "", query = "", region = "", category = "", options,
}: SearchProps) {
    const { language, t } = useLanguage();
    const { search_terms, dispatch } = useSearchHistory();
    const recent = search_terms ?? [];
    function remember(term: string) {
        if (!term || options?.saved) return;
        dispatch({ type: "rememberTerm", term });
    }
    const [draft, setDraft] = useState<string | null>(null);
    const [type, setType] = useState(kind);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const listId = useId();
    const displayQuery = query === "서울" ? filterOptionLabel(query, language) : query;
    const text = draft ?? displayQuery;
    const normalized = text.trim().toLowerCase();
    const words = normalized.split(/\s+/);
    const showRecent = open && !text.trim() && !options?.saved && recent.length > 0;
    const suggestions = open && text.trim() ? places.filter(place =>
        (!options?.open || getBusinessStatus(place.business_hours ?? null) === "open") &&
        (!options?.rated || (place.average_rating ?? 0) >= 4) && (!options?.photos || !!coverPhoto(place)) &&
        (!type || place.kind === type) && (!region || place.region === region) &&
        (!category || type !== kind || place.category === category) &&
        matchesPlaceSearch(place, words)
    ).sort((a, b) => Number(b.name.toLowerCase().startsWith(normalized)) -
        Number(a.name.toLowerCase().startsWith(normalized))).slice(0, 5) : [];

    useEffect(() => {
        if (open && active >= 0) {
            document.getElementById(listId + active)?.scrollIntoView({ block: "nearest" });
        }
    }, [active, open, listId]);

    function choose(place: CatalogPlace) {
        setOpen(false);
        remember(text.trim());
        const from = options ? "?from=" + encodeURIComponent(window.location.hash) : "";
        window.location.assign("#detail/" + placeKey(place) + from);
    }

    function submitSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (suggestions[active]) return choose(suggestions[active]);
        runSearch(text.trim() === displayQuery ? query : text.trim());
    }

    function runSearch(term: string) {
        setOpen(false);
        setActive(-1);
        remember(term);
        window.location.assign(catalogLink(
            type, term, region,
            type === kind ? category : "", options,
        ));
    }

    return (
        <>
        <form className="travel-search" role="search" onSubmit={submitSearch}
            onKeyDown={event => {
                if (showRecent && !event.nativeEvent.isComposing && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
                    event.preventDefault();
                    const terms = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(".recent-searches button:first-child"));
                    const current = terms.findIndex(button => button === event.target);
                    const next = event.key === "ArrowDown" ? current + 1 : current < 0 ? terms.length - 1 : current - 1;
                    if (next < 0 || next === terms.length) event.currentTarget.querySelector("input")?.focus();
                    else terms[next]?.focus();
                }
                if (event.key === "Escape" && !event.nativeEvent.isComposing && open) {
                    event.preventDefault();
                    setActive(-1);
                    event.currentTarget.querySelector("input")?.focus();
                    setOpen(false);
                }
            }}
            onMouseDown={event => {
                // WebKit에서 검색창의 blur가 클릭보다 먼저 목록을 닫지 않도록 해요.
                if (event.target instanceof Element && event.target.closest(".suggestions")) {
                    event.preventDefault();
                }
            }}
            onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
            }}>
            <span className="search-symbol"><Icon name="pin" /></span>
            <label>
                <span>{t(options?.saved ? "searchSaved" : "destinationSearch")}</span>
                <input
                    name="query"
                    type="search"
                    role="combobox"
                    autoComplete="off"
                    aria-autocomplete="list"
                    aria-controls={showRecent ? listId + "-history" : listId}
                    aria-haspopup={showRecent ? "dialog" : "listbox"}
                    aria-expanded={showRecent || !!suggestions.length}
                    aria-activedescendant={suggestions[active] ? listId + active : undefined}
                    value={text}
                    onFocus={() => { setActive(-1); setOpen(true); }}
                    onClick={() => setOpen(true)}
                    onChange={event => { setDraft(event.target.value); setOpen(true); setActive(-1); }}
                    onKeyDown={event => {
                        if (event.nativeEvent.isComposing) return;
                        if (suggestions.length && ["ArrowDown", "ArrowUp"].includes(event.key)) {
                            event.preventDefault();
                            const step = event.key === "ArrowDown" ? 1 : -1;
                            setActive(active < 0 && step < 0 ? suggestions.length - 1 :
                                (active + step + suggestions.length) % suggestions.length);
                        }
                    }}
                    placeholder={t("destinationPlaceholder")}
                />
            </label>
            <select aria-label={t("searchCategory")} name="kind" value={type}
                onFocus={() => setOpen(false)} onChange={event => setType(event.target.value)}>
                <option value="">{t("allCategories")}</option>
                <option value="attractions">{t("attractions")}</option>
                <option value="restaurants">{t("restaurants")}</option>
            </select>
            <button className="primary" onFocus={() => setOpen(false)}>
                <Icon name="search" size={18} />
                {t("searchButton")}
            </button>
            {showRecent && <div className="suggestions recent-searches" role="dialog" aria-label={t("recentQueries")} id={listId + "-history"}>
                <div>
                    <strong>{t("recentQueries")}</strong>
                    <button type="button" onClick={() => dispatch({ type: "removeTerm" })}>{t("clearQueries")}</button>
                </div>
                {recent.map(term => <div key={term}>
                    <button type="button" onClick={() => runSearch(term)}>
                        <Icon name="clock" size={17} /><span>{term}</span>
                    </button>
                    <button type="button" aria-label={t("removeQuery", { query: term })}
                        onClick={() => dispatch({ type: "removeTerm", term })}>
                        <Icon name="close" size={16} />
                    </button>
                </div>)}
            </div>}
            {open && text.trim() && !suggestions.length && <div className="suggestions search-any">
                <button type="button" onClick={() => runSearch(text.trim())}>
                    <Icon name="search" size={17} />{t("searchAllFor", { query: text.trim() })}
                </button>
            </div>}
            <ul className="suggestions" id={listId} role="listbox" hidden={!suggestions.length}
                aria-label={t("destinationSearch")}>
                {suggestions.map((place, index) => {
                    const photo = coverPhoto(place);
                    return (
                    <li key={placeKey(place)} id={listId + index} role="option"
                        aria-selected={active === index}
                        onClick={() => choose(place)}>
                        <span className="suggestion-photo">
                            <Icon name={place.kind === "restaurants" ? "food" : "pin"} size={18} />
                            {photo && <img src={photo} alt="" onError={event => { event.currentTarget.hidden = true; }} />}
                        </span>
                        <div><strong>{place.name}</strong><small>{place.address}</small></div>
                        <Icon name="chevron" size={14} />
                    </li>
                    );
                })}
            </ul>
        </form>
        {!options?.saved && <HistoryNotice />}
        </>
    );
}

const shortcuts = [
    ["attractions", "attractionsHint", "pin", catalogLink("attractions"), "navSights"],
    ["restaurants", "restaurantsHint", "food", catalogLink("restaurants"), "navFood"],
    ["directions", "directionsHint", "route", "#directions", "navRoutes"],
    ["myJournal", "journalHint", "book", "#journal", "navJournal"],
] as const;

export function HomeHero({ places }: { places: CatalogPlace[] }) {
    const { t } = useLanguage();
    const [slide, setSlide] = useState(0);
    const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const [hovering, setHovering] = useState(false);
    const slides = [{
        photo: "/palace-editorial.webp", caption: t("palaceCaption"), alt: t("palaceAlt"),
        href: catalogLink("", "서울"),
    }];
    const regions = new Set(["서울"]);
    for (const place of places) {
        if (place.kind !== "attractions" || !place.region || regions.has(place.region)) continue;
        const photo = coverPhoto(place);
        if (!photo) continue;
        slides.push({ photo, caption: place.name, alt: place.name, href: "#detail/" + placeKey(place) });
        regions.add(place.region);
        if (slides.length === 3) break;
    }
    const count = slides.length;
    const current = slides[slide] ?? slides[0];
    useEffect(() => {
        if (count < 2 || paused || hovering) return;
        const interval = window.setInterval(() => {
            if (!document.hidden) setSlide(index => (index + 1) % count);
        }, 8500);
        return () => window.clearInterval(interval);
    }, [count, paused, hovering]);

    return (
        <>
            <section className="hero" onMouseEnter={() => setHovering(true)}
                onMouseLeave={() => setHovering(false)}
                onFocus={event => {
                    if (event.target.matches(":focus-visible")) setPaused(true);
                }}>
                <div className="hero-photo">
                    <img key={current.photo} src={current.photo} alt={current.alt} fetchPriority="high"
                        onError={() => { setSlide(0); setPaused(true); }} />
                </div>
                <div className="hero-copy">
                    <small className="kicker">{t("heroKicker")}</small>
                    <h1>{t("homeHeading")}{t("questionMark")}</h1>
                    <p>{t("homeIntro")}</p>
                    <div className="hero-controls">
                        <a className="hero-link" href={current.href}>
                            <Icon name="pin" size={16} />
                            <span>{current.caption}</span>
                            <Icon name="arrow" size={15} />
                        </a>
                        {count > 1 && (
                            <div className="hero-pages">
                                {slides.map((item, index) => (
                                    <button key={item.href} aria-label={item.caption} aria-pressed={slide === index}
                                        onClick={() => { setSlide(index); setPaused(true); }} />
                                ))}
                                <button aria-label={t(paused ? "playBanner" : "pauseBanner")}
                                    onClick={() => setPaused(value => !value)}>
                                    <Icon name={paused ? "play" : "pause"} size={14} />
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </section>
            <SearchBar places={places} />
            <section className="shortcut-section" aria-label={t("shortcutHeading")}>
                <div className="shortcuts">
                    {shortcuts.map(([name, sub, icon, href, mobileName]) => (
                        <a href={href} key={name}>
                            <i>
                                <Icon name={icon} />
                            </i>
                            <div>
                                <strong className="wide-label">{t(name)}</strong>
                                <strong className="compact-label">{t(mobileName)}</strong>
                                <small>{t(sub)}</small>
                            </div>
                            <Icon name="chevron" size={14} />
                        </a>
                    ))}
                </div>
            </section>
        </>
    );
}
