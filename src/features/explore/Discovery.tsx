import { useState } from "react";
import { Icon } from "./Icons";
import { catalogLink, placeKey, useCollection, type CatalogPlace, type Place } from "./catalog";
import { useLanguage } from "../../i18n/LanguageProvider";
import { useCatalogText } from "../../i18n/useCatalogText";
import { filterOptionLabel } from "../../i18n/filterOptionLabels";
import { getFilterOptions } from "../../utils/getFilterOptions";
import { matchesPlaceSearch } from "../../utils/matchesPlaceSearch";
import { usePlaceFavorites } from "../../components/place/usePlaceFavorites";
import PlaceFavoriteButton from "../../components/place/PlaceFavoriteButton";
import PlaceDetail from "./PlaceDetail";

import { HomeHero, SearchBar } from "./HomeHero";
import PlaceCard from "./PlaceCard";

export default function Discovery({ page, params, detailKey, token }: { page: string; params: URLSearchParams; detailKey: string; token: string }) {
    const { language, t } = useLanguage();
    const attractions = useCollection("attractions");
    const restaurants = useCollection("restaurants");
    const af = usePlaceFavorites<{ attraction_id: number }>(token, "/api/places/favorites");
    const rf = usePlaceFavorites<{ restaurant_id: number }>(token, "/api/restaurants/favorites");
    const saved = new Set([...af.favorites?.map(row => "attractions/" + row.attraction_id) ?? [], ...rf.favorites?.map(row => "restaurants/" + row.restaurant_id) ?? []]);
    const kind = params.get("kind") || "";
    const query = params.get("q") || "";
    const [region, setRegion] = useState(params.get("region") || "");
    const [subcategory, setSubcategory] = useState("");
    const [sort, setSort] = useState("");
    const home = page === "home", personal = page === "saved";
    const groups = [{ ...attractions, kind: "attractions" }, { ...restaurants, kind: "restaurants" }]
        .filter(group => page === "detail" ? detailKey.startsWith(group.kind + "/") : !kind || kind === group.kind);
    const places = groups.flatMap(group => group.places).filter(place => !personal || saved.has(placeKey(place)));
    const regions = getFilterOptions(places.map(place => place.region));
    const categories = getFilterOptions(places.map(place => place.category));
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const candidates = places.filter(place => (!region || region === place.region) && (!subcategory || subcategory === place.category)
        && (page !== "detail" || placeKey(place) === detailKey));
    const visible = home ? candidates.slice(0, 4) : candidates;
    const attractionText = useCatalogText("/api/places", visible.filter(p => p.kind === "attractions"), language);
    const restaurantText = useCatalogText("/api/restaurants", visible.filter(p => p.kind === "restaurants"), language);
    const searchingTranslations = words.length > 0 && (attractionText.loading || restaurantText.loading);
    function display(place: CatalogPlace) {
        return (place.kind === "attractions" ? attractionText : restaurantText).display(place);
    }
    const translationNotice = (attractionText.incomplete || restaurantText.incomplete) && <p role="status">
        {t("catalogTranslationFallback")} <button onClick={() => {
            if (attractionText.incomplete) attractionText.retry();
            if (restaurantText.incomplete) restaurantText.retry();
        }}>{t("retry")}</button>
    </p>;
    const filtered = candidates.filter(place => matchesPlaceSearch(place, words) || matchesPlaceSearch(display(place), words)).map(display);
    const [countPrefix, countSuffix] = t(filtered.length === 1 ? "placeCountOne" : "placeCount").split("{count}");
    const byName = (a: Place, b: Place) => a.name.localeCompare(b.name, language);
    const byReviews = (a: CatalogPlace, b: CatalogPlace) => b.review_count - a.review_count;
    const byRating = (a: CatalogPlace, b: CatalogPlace) =>
        (b.average_rating ?? -1) - (a.average_rating ?? -1);

    if (sort === "name") {
        filtered.sort(byName);
    } else if (sort === "reviews") {
        filtered.sort((a, b) => byReviews(a, b) || byRating(a, b) || byName(a, b));
    } else if (sort === "rating") {
        filtered.sort((a, b) => byRating(a, b) || byReviews(a, b) || byName(a, b));
    }
    const ready = groups.every(group => group.status === "ready");
    const messages = groups.map(group => group.status === "ready" ? null : <div className="notice" role="status" key={group.kind}>
        {group.status === "error" ? <>
            {t(group.kind === "attractions" ? "attractionsLoadError" : "restaurantsLoadError")} <button onClick={group.retry}>{t("retry")}</button>
        </> : t(group.kind === "attractions" ? "attractionsLoading" : "restaurantsLoading")}
    </div>);
    function favorite(place: Place) {
        const state = place.kind === "attractions" ? af : rf;
        const showCaption = page === "detail" && place.kind === "restaurants";
        if (!token) return <a className="heart-button" href="#account" aria-label={t("signInToSave", { place: place.name })}>
            <Icon name="heart" size={18}/>{showCaption && t("savePlace")}
        </a>;
        if (!state.favorites) return null;
        const api = place.kind === "attractions" ? "places" : "restaurants";
        return <PlaceFavoriteButton label={place.name} showCaption={showCaption} endpoint={`/api/${api}/${place.id}/favorites`} token={token} isFavorite={saved.has(placeKey(place))} onChanged={state.refreshFavorites}/>;
    }
    if (page === "detail") {
        const place = places.find(item => placeKey(item) === detailKey);
        if (!place) return <>{messages}{ready && <p className="notice">{t("placeNotFound")}</p>}<a className="pill" href={catalogLink()}>{t("backToList")}</a></>;
        const tab = params.get("tab");
        const initialTab = tab === "reviews" || tab === "location" || (tab === "menu" && place.kind === "restaurants") ? tab : "intro";
        const translated = display(place);
        return <>{translationNotice}<PlaceDetail key={placeKey(place)} place={translated} sourceAddress={place.address} favorite={favorite(translated)} initialTab={initialTab}/></>;
    }
    if (personal && !token) return <>
        <div className="page-heading"><small className="kicker">{t("journeyHeading")}</small><h1>{t("savedPlaces")}</h1></div>
        <div className="empty">
            <Icon name="heart" size={30}/><h2>{t("savedSignInHeading")}</h2>
            <p>{t("savedSignInHint")}</p><a className="primary" href="#account">{t("signIn")}</a>
        </div>
    </>;
    return <>
        {home ? <HomeHero/> : <><div className={kind === "restaurants" ? "page-heading restaurant-heading" : "page-heading"}>{kind === "restaurants" && <i aria-hidden="true"><Icon name="compass" size={26}/></i>}<small className="kicker">{t(personal ? "journeyHeading" : "catalogKicker")}</small>
            <h1>{t(personal ? "savedPlaces" : kind === "attractions" ? "attractionsTitle" : kind === "restaurants" ? "restaurantsTitle" : "catalogTitle")}</h1>
            <p>{t(personal ? "savedListIntro" : "catalogIntro")}</p></div>
            {!personal && <SearchBar kind={kind} query={query}/>}</>}
        <section className="catalog">
            {home ? <div className="section-title"><div><small className="kicker">{t("placesKicker")}</small><h2>{t("placesHeading")}</h2></div><a href={catalogLink("", "", region)}>{t("viewAll")}　→</a></div> :
                !personal && <nav className="category-tabs" aria-label={t("placeTypes")}>{(["", "attractions", "restaurants"] as const).map(key =>
                    <a href={catalogLink(key, query)} key={key} aria-current={kind === key ? "page" : undefined}><Icon name={key === "restaurants" ? "food" : key === "attractions" ? "pin" : "compass"} size={14}/> {t(key || "allPlacesTab")}</a>)}</nav>}
            <div className="filters">
                {home ? <div className="chips">{["", ...regions].map(r => <button key={r} aria-pressed={region === r} onClick={() => setRegion(r)}>{r ? filterOptionLabel(r, language) : t("allRegionsChip")}</button>)}</div> :
                    <>
                        <span>{countPrefix}<b>{filtered.length}</b>{countSuffix}</span>
                        <select aria-label={t("regionFilter")} value={region} onChange={e => setRegion(e.target.value)}>
                            <option value="">{t("allRegions")}</option>
                            {regions.map(r => <option key={r} value={r}>{filterOptionLabel(r, language)}</option>)}
                        </select>
                        <select aria-label={t("subcategoryFilter")} value={subcategory} onChange={e => setSubcategory(e.target.value)}>
                            <option value="">{t("allSubcategories")}</option>
                            {categories.map(c => <option key={c} value={c}>{filterOptionLabel(c, language)}</option>)}
                        </select>
                        <select aria-label={t("placeSort")} value={sort} onChange={e => setSort(e.target.value)}>
                            <option value="">{t("defaultOrder")}</option>
                            <option value="name">{t("nameOrder")}</option>
                            <option value="reviews">{t("reviewCountOrder")}</option>
                            <option value="rating">{t("ratingOrder")}</option>
                        </select>
                    </>}
            </div>
            {messages}{personal && (af.favoritesError || rf.favoritesError) && <p role="alert">{t("savedPlacesError")}</p>}
            {personal && (!af.favorites || !rf.favorites) && !af.favoritesError && !rf.favoritesError && <p role="status">{t("savedPlacesLoading")}</p>}
            {translationNotice}
            <div className="place-grid">{(home ? filtered.slice(0, 4) : filtered).map(place => <PlaceCard key={placeKey(place)} place={place} favorite={favorite(place)}/>)}</div>
            {ready && !filtered.length && (!personal || (af.favorites && rf.favorites)) && <div className="empty"><Icon name="compass" size={28}/><p>{t(searchingTranslations ? "searchingPlaces" : personal && !saved.size ? "savedPlacesEmpty" : "noPlacesFound")}</p></div>}
        </section>
        {home && <div className="feature-grid">
            <a href="#journal">
                <Icon name="book"/><small>{t("journalKicker")}</small>
                <h2>{t("journalCardFirst")}<br/>{t("journalCardSecond")}</h2>
                <span>{t("startJournal")}　→</span>
            </a>
            <a href="#translate">
                <Icon name="translate"/><small>{t("translatorKicker")}</small>
                <h2>{t("translatorCardFirst")}<br/>{t("translatorCardSecond")}</h2>
                <span>{t("openTranslator")}　→</span>
            </a>
        </div>}
    </>;
}
