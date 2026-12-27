import { useEffect, useState } from "react";
import { Icon } from "../../components/ui/Icons";
import { catalogLink, placeKey, useCollection, type CatalogPlace, type Place } from "./catalog";
import { useLanguage } from "../../i18n/useLanguage";
import { catalogText } from "../../i18n/catalogText";
import { filterOptionLabel } from "../../i18n/filterOptionLabels";
import { getFilterOptions } from "../../utils/place/getFilterOptions";
import { shortRegionName } from "../../../shared/regions.js";
import { coverPhoto } from "../../utils/place/placePhoto";
import "../../style/explore.css";
import { matchesPlaceSearch } from "../../utils/place/matchesPlaceSearch";
import { usePlaceFavorites } from "../../components/place/usePlaceFavorites";
import PlaceFavoriteButton from "../../components/place/PlaceFavoriteButton";
import { distanceMeters } from "./distance";
import { useLocations } from "./useLocations";
import Folders from "./Folders";
import { GuestImportNotice } from "../journal/GuestImport";
import RecentPlaces from "./RecentPlaces";
import { getBusinessStatus } from "../restaurants/hours/getBusinessStatus";
import { HistoryNotice } from "../history/SearchHistoryProvider";
import { Recommendations } from "./Recommendations";
import { SharedTrip } from "./SharedTrip";
import SavedCourse from "./SavedCourse";
import PlaceDetail from "./PlaceDetail";

import { HomeHero, SearchBar } from "./HomeHero";
import PlaceCard from "./PlaceCard";
import { attractionCategories } from "../../../shared/attractionCategories.js";
import { restaurantCategories } from "../../../shared/restaurantCategories.js";

type DiscoveryProps = {
    page: string;
    params: URLSearchParams;
    userId: string | null;
    detailKey: string;
    token: string;
};

const catalogTabs = [
    { kind: "", label: "allPlacesTab", title: "catalogTitle", icon: "compass", categories: undefined },
    {
        kind: "attractions",
        label: "attractions",
        title: "attractionsTitle",
        icon: "pin",
        categories: attractionCategories,
    },
    {
        kind: "restaurants",
        label: "restaurants",
        title: "restaurantsTitle",
        icon: "food",
        categories: restaurantCategories,
    },
] as const;

const pageSize = 24;
const koreanNames = new Intl.Collator("ko", { numeric: true, ignorePunctuation: true });

function compareKoreanNames(a: Place, b: Place) {
    // 괄호 등은 건너뛰고, 한글로 시작하는 장소를 숫자·영문 이름보다 먼저 보여 줘요.
    const startsWithHangul = /^[^가-힣a-zA-Z0-9]*[가-힣]/;
    return Number(startsWithHangul.test(b.name)) - Number(startsWithHangul.test(a.name))
        || koreanNames.compare(a.name, b.name);
}

function homePreview(places: CatalogPlace[]) {
    const attractions = places.filter(p => p.kind === "attractions");
    const restaurants = places.filter(p => p.kind === "restaurants");
    const preview = [];
    for (let index = 0; index < Math.max(attractions.length, restaurants.length); index++) {
        if (attractions[index]) preview.push(attractions[index]);
        if (restaurants[index]) preview.push(restaurants[index]);
    }
    return preview;
}

export default function Discovery({ userId, page, params, detailKey, token }: DiscoveryProps) {
    const { language, t } = useLanguage();
    const isHomePage = page === "home";
    const isSavedPage = page === "saved";
    const isCatalog = page === "places";
    const catalogTab = catalogTabs.find(tab => tab.kind === params.get("kind")) ?? catalogTabs[0];
    const kind = catalogTab.kind;
    const query = params.get("q") || "";
    const categoryOptions = page === "places" ? catalogTab.categories : undefined;
    const [homeRegion, setHomeRegion] = useState("");
    const region = isHomePage ? homeRegion : shortRegionName(params.get("region")?.trim() || "");
    const category = params.get("category") || "";
    const subcategory = categoryOptions && !categoryOptions.includes(category) ? "" : category;
    const [previewIndex, setPreviewIndex] = useState(0);
    const [near, setNear] = useState<GeolocationCoordinates | null>(null);
    const [radius, setRadius] = useState(1000);
    const [locating, setLocating] = useState(false);
    const [locationError, setLocationError] = useState(false);
    function locate() {
        setLocationError(false);
        if (!navigator.geolocation) return setLocationError(true);
        setLocating(true);
        navigator.geolocation.getCurrentPosition(({coords}) => {
            setNear(coords);
            setLocating(false);
        }, () => { setLocating(false); setLocationError(true); },
        {enableHighAccuracy: true, timeout: 12000, maximumAge: 30000});
    }
    const defaultSort = isCatalog && language === "ko" ? "name" : "";
    const sort = params.get("sort") || defaultSort;
    const [feedback, setFeedback] = useState<{ place: string; removed: boolean } | null>(null);
    useEffect(() => {
        if (!feedback) return;
        const timeout = window.setTimeout(() => setFeedback(null), 2800);
        return () => window.clearTimeout(timeout);
    }, [feedback]);

    const open = (isCatalog || isSavedPage) && kind !== "attractions" && params.get("open") === "1";
    const [now, updateTime] = useState(() => new Date());
    useEffect(() => {
        if (!open) return;
        const refresh = () => updateTime(new Date());
        refresh();
        const timer = window.setInterval(refresh, 15000);
        document.addEventListener("visibilitychange", refresh);
        return () => {clearInterval(timer);document.removeEventListener("visibilitychange",refresh);};
    }, [open]);
    const rated = (isCatalog || isSavedPage) && params.get("rating") === "4";
    const photos = (isCatalog || isSavedPage) && params.get("photos") === "1";
    const options = { open, saved: isSavedPage, sort: sort === defaultSort ? "" : sort, rated, photos };
    const resetLink = catalogLink(kind, "", "", "", { saved: isSavedPage });
    const hasFilters = Boolean(region || subcategory || query || options.sort || rated || open || photos);
    const applied = [
        { label: query, href: catalogLink(kind, "", region, subcategory, options) },
        { label: region && filterOptionLabel(region, language), href: catalogLink(kind, query, "", subcategory, options) },
        { label: subcategory && filterOptionLabel(subcategory, language), href: catalogLink(kind, query, region, "", options) },
    ].filter(item => item.label);
    const from = params.get("from") ?? "";
    const listLink = /^#(places|saved)(\?|$)/.test(from) ? from : undefined;
    function changeFilters(nextRegion: string, nextCategory: string) {
        window.location.assign(catalogLink(kind, query, nextRegion, nextCategory, options));
    }

    const searchParams = new URLSearchParams();
    if (isCatalog && query.trim()) searchParams.set("q", query.trim());
    if (isCatalog && region) searchParams.set("region", region);
    if (isCatalog && subcategory) searchParams.set("category", subcategory);
    const search = searchParams.toString();

    const showAttractions =
        page === "detail" ? detailKey.startsWith("attractions/") : !kind || kind === "attractions";
    const showRestaurants =
        page === "detail" ? detailKey.startsWith("restaurants/") : !kind || kind === "restaurants";

    // 기본 목록은 드롭다운 선택지와 조건 없는 화면에 사용해요.
    const allAttractions = useCollection("attractions", "", showAttractions);
    const allRestaurants = useCollection("restaurants", "", showRestaurants);

    // 검색 조건이 생겼을 때만 해당 종류의 검색 API를 호출해요.
    const foundAttractions = useCollection("attractions", search, showAttractions && !!search);
    const foundRestaurants = useCollection("restaurants", search, showRestaurants && !!search);

    const attractionFavorites = usePlaceFavorites<{ attraction_id: number; created_at: string; folder?: string | null }>(
        token,
        "/api/places/favorites",
    );
    const restaurantFavorites = usePlaceFavorites<{ restaurant_id: number; created_at: string; folder?: string | null }>(
        token,
        "/api/restaurants/favorites",
    );
    const [folder, setFolder] = useState("");
    const folders = new Map<string, string>();
    for (const row of attractionFavorites.favorites ?? [])
        if (row.folder) folders.set("attractions/"+row.attraction_id, row.folder);
    for (const row of restaurantFavorites.favorites ?? [])
        if (row.folder) folders.set("restaurants/"+row.restaurant_id, row.folder);
    const saved = new Map<string, number>();
    for (const row of attractionFavorites.favorites ?? [])
        saved.set("attractions/" + row.attraction_id, Date.parse(row.created_at) || 0);
    for (const row of restaurantFavorites.favorites ?? [])
        saved.set("restaurants/" + row.restaurant_id, Date.parse(row.created_at) || 0);

    const groups = [
        ...(showAttractions
            ? [{ ...(search ? foundAttractions : allAttractions), kind: "attractions" }]
            : []),
        ...(showRestaurants
            ? [{ ...(search ? foundRestaurants : allRestaurants), kind: "restaurants" }]
            : []),
    ];

    const places = groups
        .flatMap(group => group.places)
        .filter(place => !isSavedPage || saved.has(placeKey(place)));

    const optionPlaces = isCatalog
        ? [
              ...(showAttractions ? allAttractions.places : []),
              ...(showRestaurants ? allRestaurants.places : []),
          ]
        : places;

    const regions = getFilterOptions([...optionPlaces.map(place => place.region), region]);

    const categories =
        categoryOptions ?? getFilterOptions([...optionPlaces.map(place => place.category), subcategory]);

    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const matches = isCatalog
        ? places
        : places.filter(
              place =>
                  (!region || region === place.region) &&
                  (!subcategory || subcategory === place.category) &&
                  (page !== "detail" || placeKey(place) === detailKey),
          );

    const locations = useLocations(matches, !!near, near);
    const distance = (p: Place) => near ? distanceMeters(near, p) : Infinity;
    const candidates = matches.map(locations.locate).filter(place =>
        (!isSavedPage || !folder || folders.get(placeKey(place)) === folder) &&
        (!open || (place.kind === "restaurants" && getBusinessStatus(place.business_hours ?? null, now) === "open")) &&
        (!near || distance(place) <= radius) &&
        (!rated || (place.average_rating ?? 0) >= 4) && (!photos || !!coverPhoto(place))
    );
    if (isSavedPage && !sort) {
        candidates.sort((a, b) => (saved.get(placeKey(b)) ?? 0) - (saved.get(placeKey(a)) ?? 0));
    }
    const byName = language === "ko" ? compareKoreanNames
        : (a: Place, b: Place) => a.name.localeCompare(b.name, language);
    const byReviews = (a: CatalogPlace, b: CatalogPlace) => b.review_count - a.review_count;
    const byRating = (a: CatalogPlace, b: CatalogPlace) =>
        (b.average_rating ?? -1) - (a.average_rating ?? -1);
    // 한국어는 페이지를 나누기 전에 원문으로 정렬하고, 다른 언어는 번역 후 정렬해요.
    const sortTranslatedNames = sort === "name" && language !== "ko";
    if (sort === "name" && language === "ko") candidates.sort(byName);
    if (sort === "reviews") candidates.sort((a, b) => byReviews(a, b) || byRating(a, b) || byName(a, b));
    if (sort === "rating") candidates.sort((a, b) => byRating(a, b) || byReviews(a, b) || byName(a, b));

    if (near) candidates.sort((a,b) => distance(a) - distance(b));
    const requestedPage = Number(params.get("page"));
    function currentPage(total: number) {
        return Number.isSafeInteger(requestedPage) && requestedPage > 0
            ? Math.min(requestedPage, Math.max(1, Math.ceil(total / pageSize))) : 1;
    }
    function pageItems(items: CatalogPlace[]) {
        const offset = (currentPage(items.length) - 1) * pageSize;
        return items.slice(offset, offset + pageSize);
    }
    const preview = isHomePage ? homePreview(candidates) : [];
    const previewPages = Math.ceil(preview.length / 4);
    const previewPage = previewIndex % (previewPages || 1);
    const visible = preview.slice(previewPage * 4, previewPage * 4 + 4);
    const selected = page === "detail" ? candidates[0] : undefined;
    const related = selected?.region
        ? places.filter(place => place.region === selected.region && place.id !== selected.id).slice(0, 3)
        : [];
    function display(place: CatalogPlace) {
        return catalogText(place, language);
    }
    const matching = isSavedPage && words.length
        ? candidates.filter(place => matchesPlaceSearch(place, words) || matchesPlaceSearch(display(place), words))
        : candidates;
    const ordered = sortTranslatedNames && !near ? matching.map(display).sort(byName) : matching;
    const total = ordered.length;
    const totalPages = Math.ceil(total / pageSize);
    const pageNumber = currentPage(total);
    const filtered = isHomePage ? visible.map(display)
        : sortTranslatedNames && !near ? pageItems(ordered) : pageItems(ordered).map(display);
    const [countPrefix, countSuffix] = t(total === 1 ? "placeCountOne" : "placeCount").split("{count}");
    const pageLink = (page: number) => catalogLink(kind, query, region, subcategory, { ...options, page });
    const ready = groups.every(group => group.status === "ready");
    const messages = groups.map(group =>
        group.status === "ready" ? null : (
            <div className="notice" role="status" key={group.kind}>
                {group.status === "error" ? (
                    <>
                        {t(
                            group.kind === "attractions"
                                ? "attractionsLoadError"
                                : "restaurantsLoadError",
                        )}{" "}
                        <button onClick={group.retry}>{t("retry")}</button>
                    </>
                ) : (
                    t(group.kind === "attractions" ? "attractionsLoading" : "restaurantsLoading")
                )}
            </div>
        ),
    );

    const filterOptionErrors = [
        {
            label: t("attractions"),
            show: showAttractions,
            collection: allAttractions,
        },
        {
            label: t("restaurants"),
            show: showRestaurants,
            collection: allRestaurants,
        },
    ].filter(item => isCatalog && search !== "" && item.show && item.collection.status === "error");

    const favoritesLoaded = Boolean(attractionFavorites.favorites && restaurantFavorites.favorites);
    const favoritesError = attractionFavorites.favoritesError || restaurantFavorites.favoritesError;

    const favoriteNotice = (
        <>
            {token && favoritesError && (
                <p role="alert" className="notice">{t("savedPlacesError")}{" "}
                    <button type="button" onClick={() => {
                        if (attractionFavorites.favoritesError) attractionFavorites.refreshFavorites();
                        if (restaurantFavorites.favoritesError) restaurantFavorites.refreshFavorites();
                    }}>{t("retry")}</button>
                </p>
            )}
            {feedback && (
                <div role="status" className="save-feedback">
                    <Icon name="check" size={18} />
                    <span>{t(feedback.removed ? "removedFeedback" : "savedFeedback", { place: feedback.place })}</span>
                    {!isSavedPage && <a href="#saved">{t("savedPlaces")}</a>}
                </div>
            )}
        </>
    );

    function favorite(place: Place) {
        const state = place.kind === "attractions" ? attractionFavorites : restaurantFavorites;
        const showCaption = page === "detail" && place.kind === "restaurants";
        if (!token)
            return (
                <a
                    className="heart-button"
                    href="#account"
                    aria-label={t("signInToSave", { place: place.name })}
                >
                    <Icon name="heart" size={18} />
                    {showCaption && t("savePlace")}
                </a>
            );
        if (!state.favorites) return null;
        const api = place.kind === "attractions" ? "places" : "restaurants";
        return (
            <PlaceFavoriteButton
                label={place.name}
                showCaption={showCaption}
                endpoint={`/api/${api}/${place.id}/favorites`}
                token={token}
                isFavorite={saved.has(placeKey(place))}
                onChanged={(createdAt) => {
                    const removed = saved.has(placeKey(place));
                    if (place.kind === "attractions") {
                        attractionFavorites.updateFavorites(rows => removed
                            ? rows.filter(row => row.attraction_id !== place.id)
                            : [...rows, { attraction_id: place.id, created_at: createdAt }]);
                    } else {
                        restaurantFavorites.updateFavorites(rows => removed
                            ? rows.filter(row => row.restaurant_id !== place.id)
                            : [...rows, { restaurant_id: place.id, created_at: createdAt }]);
                    }
                    setFeedback({ place: place.name, removed });
                }}
            />
        );
    }
    if (page === "detail") {
        const place = places.find(item => placeKey(item) === detailKey);
        if (!place)
            return (
                <>
                    {messages}
                    {ready && <p className="notice">{t("placeNotFound")}</p>}
                    <a className="pill" href={catalogLink()}>
                        {t("backToList")}
                    </a>
                </>
            );
        const tab = params.get("tab");
        const initialTab =
            tab === "reviews" || tab === "location" || (tab === "menu" && place.kind === "restaurants")
                ? tab
                : "intro";
        const translated = display(place);
        return (
            <>
                {favoriteNotice}
                <HistoryNotice />
                <RecentPlaces userId={userId} current={placeKey(place)} />
                <PlaceDetail
                    listLink={listLink}
                    related={related.map(display)}
                    key={placeKey(place)}
                    place={translated}
                    sourceAddress={place.address}
                    favorite={favorite(translated)}
                    initialTab={initialTab}
                />
            </>
        );
    }
    const shared = isSavedPage && !kind && params.has("trip") && (ready ?
        <SharedTrip key={params.toString() + userId} params={params} member={!!userId} catalog={groups.flatMap(g=>g.places)}/> :
        <p role="status">{t("pageLoading")}</p>);
    if (isSavedPage && !token)
        return (
            <>
                <div className="page-heading">
                    <small className="kicker">{t("journeyHeading")}</small>
                    <h1>{t("savedPlaces")}</h1>
                </div>
                {shared}
                <div className="empty">
                    <Icon name="heart" size={30} />
                    <h2>{t("savedSignInHeading")}</h2>
                    <p>{t("savedSignInHint")}</p>
                    <a className="primary" href="#account">
                        {t("signIn")}
                    </a>
                </div>
            </>
        );
    return (
        <>
            {isHomePage ? (
                <>
                    {userId && <GuestImportNotice key={userId} userId={userId} />}
                    <HomeHero places={places} />
                    <RecentPlaces userId={userId} key={userId ?? "guest"} places={places.map(display)} />
                    {userId && ready && favoritesLoaded && <Recommendations key={userId} places={places} saved={saved} favorite={favorite}/>}
                </>
            ) : (
                <>
                    <div
                        className={
                            kind === "restaurants" ? "page-heading restaurant-heading" : "page-heading"
                        }
                    >
                        {kind === "restaurants" && (
                            <i aria-hidden="true">
                                <Icon name="compass" size={26} />
                            </i>
                        )}
                        <small className="kicker">
                            {t(isSavedPage ? "journeyHeading" : "catalogKicker")}
                        </small>
                        <h1>{t(isSavedPage ? "savedPlaces" : catalogTab.title)}</h1>
                        <p>{t(isSavedPage ? "savedListIntro" : "catalogIntro")}</p>
                    </div>
                    <SearchBar key={params.toString()} kind={kind} query={query} region={region} category={subcategory}
                        options={options} places={optionPlaces.map(display)} />
                </>
            )}
            {isSavedPage && userId && ready && favoritesLoaded && places.length > 0 &&
                <Folders key={userId} places={places.map(display)} folders={folders} filter={folder} onFilter={setFolder}
                    onChanged={(place, value) => {
                        if (place.kind === "attractions") attractionFavorites.updateFavorites(rows =>
                            rows.map(r => r.attraction_id === place.id ? {...r,folder:value} : r));
                        else restaurantFavorites.updateFavorites(rows =>
                            rows.map(r => r.restaurant_id === place.id ? {...r,folder:value} : r));
                    }} />}
            {shared}
            {isSavedPage && <HistoryNotice />}
            {isSavedPage && !kind && userId && ready && favoritesLoaded &&
                <SavedCourse owner={userId} key={userId} places={places} catalog={groups.flatMap(group => group.places)} />}
            <section className="catalog">
                {isHomePage ? (
                    <div className="section-title">
                        <div>
                            <small className="kicker">{t("placesKicker")}</small>
                            <h2>{t("placesHeading")}</h2>
                        </div>
                        <div className="preview-actions">
                            {previewPages > 1 && (
                                <>
                                    <button aria-label={t("previousPlaces")} onClick={() => setPreviewIndex((previewPage + previewPages - 1) % previewPages)}>
                                        <Icon name="back" size={16} />
                                    </button>
                                    <button aria-label={t("nextPlaces")} onClick={() => setPreviewIndex((previewPage + 1) % previewPages)}>
                                        <Icon name="arrow" size={16} />
                                    </button>
                                </>
                            )}
                            <a href={catalogLink("", "", region)}>{t("viewAll")} <Icon name="arrow" size={14} /></a>
                        </div>
                    </div>
                ) : (
                    <nav className="category-tabs" aria-label={t("placeTypes")}>
                        {catalogTabs.map(tab => (
                            <a href={catalogLink(tab.kind, query, region, tab.kind === kind ? subcategory : "", options)}
                                key={tab.kind} aria-current={kind === tab.kind ? "page" : undefined}>
                                <Icon name={tab.icon} size={16} /> {t(tab.label)}
                            </a>
                        ))}
                    </nav>
                )}
                {isCatalog && <div className="trip-row">
                    <button type="button" aria-pressed={!!near} disabled={locating}
                        onClick={() => near ? setNear(null) : locate()}>
                        {t(locating ? "locatingYou" : near ? "endNearby" : "nearby")}
                    </button>
                    {near && <>
                        {[500,1000,3000].map(m => <button key={m} aria-pressed={radius === m}
                            onClick={() => setRadius(m)}>{m < 1000 ? "500 m" : m / 1000 + " km"}</button>)}
                        <small>{t("straightDistance")} · ±{Math.round(near.accuracy)} m</small>
                    </>}
                    {near && locations.busy && <small role="status">{t("searchingPlaces")}</small>}
                    {near && locations.failed && <small role="status">{t("partialLocations")}</small>}
                    {locationError && <small role="alert">{t("nearError")}</small>}
                </div>}
                <div className={isHomePage ? "filters" : "filters catalog-filters"}>
                    {isHomePage ? (
                        <div className="chips">
                            {["", ...regions].map(r => (
                                <button key={r} aria-pressed={region === r} onClick={() => {
                                    setHomeRegion(r);
                                    setPreviewIndex(0);
                                }}>
                                    {r ? filterOptionLabel(r, language) : t("allRegionsChip")}
                                </button>
                            ))}
                        </div>
                    ) : (
                        <>
                            <span role="status">
                                {ready && (!isSavedPage || favoritesLoaded)
                                    ? <>{countPrefix}<b>{total}</b>{countSuffix}</>
                                    : t("searchingPlaces")}
                            </span>
                            <div className="quick-filters" role="group" aria-label={t("quickFilters")}>
                                {kind !== "attractions" && <button type="button" aria-pressed={open}
                                    onClick={() => window.location.assign(catalogLink(kind, query, region, subcategory,
                                        {...options, open:!open}))}><Icon name="clock" size={16} />{t("openNow")}</button>}
                                {(["rated", "photos"] as const).map(key => (
                                    <button key={key} type="button" aria-pressed={options[key]}
                                        onClick={() => window.location.assign(catalogLink(kind, query, region, subcategory,
                                            { ...options, [key]: !options[key] }))}>
                                        <Icon name={key === "rated" ? "star" : "camera"} size={16} />
                                        {t(key === "rated" ? "ratedFour" : "withPhotos")}
                                    </button>
                                ))}
                            </div>
                            <select
                                aria-label={t("regionFilter")}
                                value={region}
                                onChange={e => changeFilters(e.target.value, subcategory)}
                            >
                                <option value="">{t("allRegions")}</option>
                                {regions.map(r => (
                                    <option key={r} value={r}>
                                        {filterOptionLabel(r, language)}
                                    </option>
                                ))}
                            </select>
                            <select
                                aria-label={t("subcategoryFilter")}
                                value={subcategory}
                                onChange={e => changeFilters(region, e.target.value)}
                            >
                                <option value="">{t("allSubcategories")}</option>
                                {categories.map(c => (
                                    <option key={c} value={c}>
                                        {filterOptionLabel(c, language)}
                                    </option>
                                ))}
                            </select>
                            <select
                                hidden={!!near} aria-label={t("placeSort")}
                                value={sort}
                                onChange={e => {
                                    const next = e.target.value;
                                    window.location.assign(catalogLink(kind, query, region, subcategory, { ...options, sort: next === defaultSort ? "" : next }));
                                }}
                            >
                                {!defaultSort && <option value="">{t(isSavedPage ? "recentSavedOrder" : "defaultOrder")}</option>}
                                <option value="name">{t(defaultSort === "name" ? "defaultOrder" : "nameOrder")}</option>
                                <option value="reviews">{t("reviewCountOrder")}</option>
                                <option value="rating">{t("ratingOrder")}</option>
                            </select>
                            {hasFilters && <div className="applied-filters">
                                {applied.map(({ label, href }) => <a key={href} href={href}
                                    aria-label={t("removeCondition", { value: label })}>
                                    <span>{label}</span><Icon name="close" size={14} />
                                </a>)}
                                <a className="reset-link" href={resetLink}>
                                    <Icon name="close" size={15} /> {t("resetFilters")}
                                </a>
                            </div>}
                        </>
                    )}
                </div>
                {messages}
                {!ready && groups.some(group => group.status === "loading") && !filtered.length && (
                    <div className="place-grid placeholders" aria-hidden="true">
                        {[0, 1, 2, 3].map(index => <div key={index} />)}
                    </div>
                )}
                {filterOptionErrors.map(({ label, collection }) => (
                    <div className="notice" role="alert" key={label}>
                        {t("filterOptionsLoadError", { kind: label })}{" "}
                        <button type="button" onClick={collection.retry}>
                            {t("retry")}
                        </button>
                    </div>
                ))}

                {favoriteNotice}
                {isSavedPage && !favoritesLoaded && !favoritesError && (
                    <p role="status">{t("savedPlacesLoading")}</p>
                )}
                <div className="place-grid" key={[region, previewPage, sort, pageNumber].join("-")}>
                    {filtered.map(place => (
                        <PlaceCard meters={near ? distance(place) : undefined} key={placeKey(place)} place={place} favorite={favorite(place)}
                            listLink={isHomePage ? undefined : pageLink(pageNumber)} />
                    ))}
                </div>
                {!isHomePage && totalPages > 1 && (
                    <nav className="page-links" aria-label={t("pageNav")}>
                        {pageNumber > 1 && <a href={pageLink(pageNumber - 1)} aria-label={t("previousPlaces")}><Icon name="back" size={16} /></a>}
                        {Array.from({ length: totalPages }, (_, index) => index + 1)
                            .filter(n => n === 1 || n === totalPages || Math.abs(n - pageNumber) <= 1)
                            .map(n => (
                                <span key={n}>
                                    {((n === pageNumber - 1 && n > 2) || (n === totalPages && n > pageNumber + 2)) && "…"}
                                    <a href={pageLink(n)} aria-current={n === pageNumber ? "page" : undefined}>{n}</a>
                                </span>
                            ))}
                        {pageNumber < totalPages && <a href={pageLink(pageNumber + 1)} aria-label={t("nextPlaces")}><Icon name="arrow" size={16} /></a>}
                    </nav>
                )}
                {ready && !locations.busy && !filtered.length && (!isSavedPage || favoritesLoaded) && (
                    <div className="empty">
                        <Icon name="compass" size={28} />
                        <p>{t(isSavedPage && !saved.size ? "savedPlacesEmpty" : "noPlacesFound")}</p>
                        {hasFilters
                            ? <a className="pill" href={resetLink}>{t("resetFilters")}</a>
                            : <a className="pill" href={catalogLink()}>{t("catalogTitle")}</a>}
                    </div>
                )}
            </section>
            {isHomePage && (
                <div className="feature-grid">
                    <a href="#journal">
                        <Icon name="book" />
                        <small>{t("journalKicker")}</small>
                        <h2>
                            {t("journalCardFirst")}
                            <br />
                            {t("journalCardSecond")}
                        </h2>
                        <span>{t("startJournal")}　→</span>
                    </a>
                    <a href="#translate">
                        <Icon name="translate" />
                        <small>{t("translatorKicker")}</small>
                        <h2>
                            {t("translatorCardFirst")}
                            <br />
                            {t("translatorCardSecond")}
                        </h2>
                        <span>{t("openTranslator")}　→</span>
                    </a>
                </div>
            )}
        </>
    );
}
