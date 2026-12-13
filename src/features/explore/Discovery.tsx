import { useState } from "react";
import { Icon } from "../../components/ui/Icons";
import { catalogLink, placeKey, useCollection, type CatalogPlace, type Place } from "./catalog";
import { useLanguage } from "../../i18n/useLanguage";
import { useCatalogText } from "../../i18n/useCatalogText";
import { filterOptionLabel } from "../../i18n/filterOptionLabels";
import { getFilterOptions } from "../../utils/place/getFilterOptions";
import { shortRegionName } from "../../../shared/regions.js";
import { matchesPlaceSearch } from "../../utils/place/matchesPlaceSearch";
import { usePlaceFavorites } from "../../components/place/usePlaceFavorites";
import PlaceFavoriteButton from "../../components/place/PlaceFavoriteButton";
import PlaceDetail from "./PlaceDetail";

import { HomeHero, SearchBar } from "./HomeHero";
import PlaceCard from "./PlaceCard";
import { attractionCategories } from "../../../shared/attractionCategories.js";
import { restaurantCategories } from "../../../shared/restaurantCategories.js";

type DiscoveryProps = {
    page: string;
    params: URLSearchParams;
    detailKey: string;
    token: string;
};

const catalogTabs = [
    { kind: "", label: "allPlacesTab", title: "catalogTitle", icon: "compass", categories: undefined },
    { kind: "attractions", label: "attractions", title: "attractionsTitle", icon: "pin", categories: attractionCategories },
    { kind: "restaurants", label: "restaurants", title: "restaurantsTitle", icon: "food", categories: restaurantCategories },
] as const;

export default function Discovery({ page, params, detailKey, token }: DiscoveryProps) {
    const { language, t } = useLanguage();
    const kind = params.get("kind") || "";
    const query = params.get("q") || "";
    const catalogTab = catalogTabs.find(tab => tab.kind === kind) ?? catalogTabs[0];
    const categoryOptions = page === "places" ? catalogTab.categories : undefined;
    const [region, setRegion] = useState(shortRegionName(params.get("region")?.trim() || ""));
    const [subcategory, setSubcategory] = useState(() => {
        const category = params.get("category") || "";
        return categoryOptions && !categoryOptions.includes(category) ? "" : category;
    });
    const [sort, setSort] = useState("");

    const isHomePage = page === "home";
    const isSavedPage = page === "saved";
    const isCatalog = page === "places";
    function changeFilters(nextRegion: string, nextCategory: string) {
        if (isCatalog) {
            window.location.assign(catalogLink(kind, query, nextRegion, nextCategory));
            return;
        }

        setRegion(nextRegion);
        setSubcategory(nextCategory);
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

    const attractionFavorites = usePlaceFavorites<{ attraction_id: number }>(
        token,
        "/api/places/favorites"
    );
    const restaurantFavorites = usePlaceFavorites<{ restaurant_id: number }>(
        token,
        "/api/restaurants/favorites"
    );
    const saved = new Set([
        ...(attractionFavorites.favorites?.map(row => "attractions/" + row.attraction_id) ?? []),
        ...(restaurantFavorites.favorites?.map(row => "restaurants/" + row.restaurant_id) ?? []),
    ]);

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

    const categories = categoryOptions ?? getFilterOptions([...optionPlaces.map(place => place.category), subcategory]);

    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const candidates = isCatalog
        ? places
        : places.filter(
              place =>
                  (!region || region === place.region) &&
                  (!subcategory || subcategory === place.category) &&
                  (page !== "detail" || placeKey(place) === detailKey)
          );

    const visible = isHomePage ? candidates.slice(0, 4) : candidates;
    const attractionText = useCatalogText(
        "/api/places",
        visible.filter(p => p.kind === "attractions"),
        language
    );
    const restaurantText = useCatalogText(
        "/api/restaurants",
        visible.filter(p => p.kind === "restaurants"),
        language
    );
    const searchingTranslations =
        words.length > 0 && (attractionText.loading || restaurantText.loading);
    function display(place: CatalogPlace) {
        return (place.kind === "attractions" ? attractionText : restaurantText).display(place);
    }
    const translationNotice = (attractionText.incomplete || restaurantText.incomplete) && (
        <p role="status">
            {t("catalogTranslationFallback")}{" "}
            <button
                onClick={() => {
                    if (attractionText.incomplete) attractionText.retry();
                    if (restaurantText.incomplete) restaurantText.retry();
                }}
            >
                {t("retry")}
            </button>
        </p>
    );
    const filtered = isCatalog
        ? candidates.map(display)
        : candidates
              .filter(
                  place =>
                      matchesPlaceSearch(place, words) || matchesPlaceSearch(display(place), words)
              )
              .map(display);

    const [countPrefix, countSuffix] = t(
        filtered.length === 1 ? "placeCountOne" : "placeCount"
    ).split("{count}");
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
    const messages = groups.map(group =>
        group.status === "ready" ? null : (
            <div className="notice" role="status" key={group.kind}>
                {group.status === "error" ? (
                    <>
                        {t(
                            group.kind === "attractions"
                                ? "attractionsLoadError"
                                : "restaurantsLoadError"
                        )}{" "}
                        <button onClick={group.retry}>{t("retry")}</button>
                    </>
                ) : (
                    t(group.kind === "attractions" ? "attractionsLoading" : "restaurantsLoading")
                )}
            </div>
        )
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
                onChanged={state.refreshFavorites}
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
            tab === "reviews" ||
            tab === "location" ||
            (tab === "menu" && place.kind === "restaurants")
                ? tab
                : "intro";
        const translated = display(place);
        return (
            <>
                {translationNotice}
                <PlaceDetail
                    key={placeKey(place)}
                    place={translated}
                    sourceAddress={place.address}
                    favorite={favorite(translated)}
                    initialTab={initialTab}
                />
            </>
        );
    }
    if (isSavedPage && !token)
        return (
            <>
                <div className="page-heading">
                    <small className="kicker">{t("journeyHeading")}</small>
                    <h1>{t("savedPlaces")}</h1>
                </div>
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
                <HomeHero />
            ) : (
                <>
                    <div
                        className={
                            kind === "restaurants"
                                ? "page-heading restaurant-heading"
                                : "page-heading"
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
                    {!isSavedPage && (
                        <SearchBar
                            kind={kind}
                            query={query}
                            region={region}
                            category={subcategory}
                        />
                    )}
                </>
            )}
            <section className="catalog">
                {isHomePage ? (
                    <div className="section-title">
                        <div>
                            <small className="kicker">{t("placesKicker")}</small>
                            <h2>{t("placesHeading")}</h2>
                        </div>
                        <a href={catalogLink("", "", region)}>{t("viewAll")}　→</a>
                    </div>
                ) : (
                    !isSavedPage && (
                        <nav className="category-tabs" aria-label={t("placeTypes")}>
                            {catalogTabs.map(tab => (
                                <a
                                    href={catalogLink(
                                        tab.kind,
                                        query,
                                        region,
                                        tab.kind === kind ? subcategory : ""
                                    )}
                                    key={tab.kind}
                                    aria-current={kind === tab.kind ? "page" : undefined}
                                >
                                    <Icon name={tab.icon} size={14} /> {t(tab.label)}
                                </a>
                            ))}
                        </nav>
                    )
                )}
                <div className="filters">
                    {isHomePage ? (
                        <div className="chips">
                            {["", ...regions].map(r => (
                                <button
                                    key={r}
                                    aria-pressed={region === r}
                                    onClick={() => setRegion(r)}
                                >
                                    {r ? filterOptionLabel(r, language) : t("allRegionsChip")}
                                </button>
                            ))}
                        </div>
                    ) : (
                        <>
                            <span>
                                {countPrefix}
                                <b>{filtered.length}</b>
                                {countSuffix}
                            </span>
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
                                aria-label={t("placeSort")}
                                value={sort}
                                onChange={e => setSort(e.target.value)}
                            >
                                <option value="">{t("defaultOrder")}</option>
                                <option value="name">{t("nameOrder")}</option>
                                <option value="reviews">{t("reviewCountOrder")}</option>
                                <option value="rating">{t("ratingOrder")}</option>
                            </select>
                        </>
                    )}
                </div>
                {messages}
                {filterOptionErrors.map(({ label, collection }) => (
                    <div className="notice" role="alert" key={label}>
                        {t("filterOptionsLoadError", { kind: label })}{" "}
                        <button type="button" onClick={collection.retry}>
                            {t("retry")}
                        </button>
                    </div>
                ))}

                {isSavedPage && favoritesError && <p role="alert">{t("savedPlacesError")}</p>}
                {isSavedPage && !favoritesLoaded && !favoritesError && (
                    <p role="status">{t("savedPlacesLoading")}</p>
                )}
                {translationNotice}
                <div className="place-grid">
                    {(isHomePage ? filtered.slice(0, 4) : filtered).map(place => (
                        <PlaceCard key={placeKey(place)} place={place} favorite={favorite(place)} />
                    ))}
                </div>
                {ready && !filtered.length && (!isSavedPage || favoritesLoaded) && (
                    <div className="empty">
                        <Icon name="compass" size={28} />
                        <p>
                            {t(
                                searchingTranslations
                                    ? "searchingPlaces"
                                    : isSavedPage && !saved.size
                                      ? "savedPlacesEmpty"
                                      : "noPlacesFound"
                            )}
                        </p>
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
