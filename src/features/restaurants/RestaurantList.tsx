import PlaceManagementList from "../../components/place/PlaceManagementList";
import { useEffect, useState } from "react";
import type { Restaurant } from "./Restaurant";
import { useAdminSession } from "../auth/useAdminSession";
import PlaceSearchInput from "../../components/place/PlaceSearchInput";
import "../../style/place/PlaceFilters.css";
import PlaceRegionFilter from "../../components/place/PlaceRegionFilter";
import RestaurantForm from "./RestaurantForm";
import RestaurantMenuForm from "./menu/RestaurantMenuForm";
import RestaurantDeleteButton from "./RestaurantDeleteButton";
import RestaurantListItem from "./RestaurantListItem";
import { getFilterOptions } from "../../utils/place/getFilterOptions";
import { matchesPlaceSearch } from "../../utils/place/matchesPlaceSearch";
import PlaceFavoriteButton from "../../components/place/PlaceFavoriteButton";
import { usePlaceFavorites } from "../../components/place/usePlaceFavorites";
import FavoritesOnlyCheckbox from "../../components/place/FavoritesOnlyCheckbox";

// import RestaurantMenu from "./menu/RestaurantMenu";
// import PlaceDetails from "../../components/place/PlaceDetails";
// import RestaurantDeleteButton from "./RestaurantDeleteButton";

// export type Restaurant = {
//     id: number;
//     name: string;
//     address: string | null;
//     description: string | null;
//     phone: string | null;
//     image_url: string | null;
// };

type RestaurantFavorite = {
    restaurant_id: number;
    created_at: string;
};

export default function RestaurantList({initialId}:{initialId?:number}) {
    const [restaurants, setRestaurants] = useState<Restaurant[] | null>(null);
    const [selectedId, setSelectedId] = useState<number | null>(initialId ?? null);
    const [expandedIds, setExpandedIds] = useState<number[]>([]);
    const [menuRevision, setMenuRevision] = useState(0);
    const [keyword, setKeyword] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");
    const [selectedRegion, setSelectedRegion] = useState("");
    const [error, setError] = useState("");
    const { token, isAdmin } = useAdminSession();
    const { favorites, favoritesError, refreshFavorites } = usePlaceFavorites<RestaurantFavorite>(
        token,
        "/api/restaurants/favorites",
    );
    const [favoritesOnly, setFavoritesOnly] = useState(false);
    const showFavoritesOnly = Boolean(token) && favoritesOnly;

    useEffect(() => {
        const controller = new AbortController();

        async function loadRestaurants() {
            try {
                const response = await fetch("/api/restaurants", {
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error(`맛집 목록을 불러오지 못했어요.`);
                }

                const data: Restaurant[] = await response.json();
                setRestaurants(data);
            } catch (err) {
                if (controller.signal.aborted) return;
                setError(err instanceof Error ? err.message : "맛집 목록을 불러오지 못했어요.");
            }
        }

        loadRestaurants();
        return () => controller.abort();
    }, []);

    function handleToggle(id: number) {
        setExpandedIds((current) =>
            current.includes(id) ? current.filter((openId) => openId !== id) : [...current, id],
        );
    }

    function handleDeleted(id: number) {
        setRestaurants((current) => current?.filter((restaurant) => restaurant.id !== id) ?? null);
        setSelectedId((current) => (current === id ? null : current));
        setExpandedIds((current) => current.filter((openId) => openId !== id));
        refreshFavorites();
    }

    const selectedRestaurant = restaurants?.find((restaurant) => restaurant.id === selectedId) ?? null;

    const searchText = keyword.trim().toLowerCase();
    const words = searchText ? searchText.split(/\s+/) : [];

    const places = restaurants ?? [];
    const categories = getFilterOptions(places.map((restaurant) => restaurant.food_category));
    const regions = getFilterOptions(places.map((restaurant) => restaurant.region));
    const activeCategory = categories.includes(selectedCategory) ? selectedCategory : "";
    const activeRegion = regions.includes(selectedRegion) ? selectedRegion : "";

    // const filteredRestaurants = ( restaurants ?? []).filter((restaurant) => restaurant.name.toLowerCase().includes(searchText));
    const filteredRestaurants = places.filter((restaurant) => {
        // const name = restaurant.name.toLowerCase();
        // const address = (restaurant.address ?? "").toLowerCase();

        // return name.includes(searchText) || address.includes(searchText);

        if (activeRegion && restaurant.region !== activeRegion) {
            return false;
        }

        if (activeCategory && restaurant.food_category !== activeCategory) {
            return false;
        }

        if (showFavoritesOnly) {
            const isFavorite = favorites?.some((favorite) => favorite.restaurant_id === restaurant.id);
            if (!isFavorite) {
                return false;
            }
        }
        return matchesPlaceSearch(restaurant, words);
    });

    const favoriteStatus = token
        ? favoritesError ||
          (favorites === null ? "즐겨찾기를 불러오는 중…" : `내 즐겨찾기 ${favorites.length}곳`)
        : "";

    return (
        <div className="management-workspace">
            {isAdmin && restaurants !== null && (
                <section className="management-card management-editor">
                    <h2>{selectedRestaurant ? "맛집 수정" : "새 맛집 등록"}</h2>
                    <label className="place-editor-select">
                        등록하거나 수정할 맛집
                        <select
                            value={selectedId ?? ""}
                            onChange={(event) => {
                                const id = event.currentTarget.value;
                                setSelectedId(id === "" ? null : Number(id));
                            }}
                        >
                            <option value="">새 맛집 등록</option>
                            {restaurants.map((restaurant) => (
                                <option key={restaurant.id} value={restaurant.id}>
                                    #{restaurant.id} · {restaurant.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    {/* {selectedRestaurant && (
                        <button type="button" onClick={() => setSelectedId(null)}>
                            새 맛집 등록으로 돌아가기
                        </button>
                    )} */}
                    <RestaurantForm
                        key={selectedRestaurant?.id ?? "new"}
                        token={token}
                        initialRestaurant={selectedRestaurant}
                        onSaved={(savedRestaurant) => {
                            setRestaurants((current) => {
                                const list = current ?? [];

                                if (selectedRestaurant) {
                                    return list.map((restaurant) =>
                                        restaurant.id === savedRestaurant.id
                                            ? savedRestaurant
                                            : restaurant,
                                    );
                                }

                                return [...list, savedRestaurant];
                            });
                        }}
                    />
                    {selectedRestaurant && (
                        <RestaurantDeleteButton
                            key={`delete-${selectedRestaurant.id}`}
                            restaurant={selectedRestaurant}
                            token={token}
                            onDeleted={handleDeleted}
                        />
                    )}
                </section>
            )}
            {isAdmin && selectedRestaurant && (
                <section className="management-card restaurant-menu-create">
                    <RestaurantMenuForm
                        key={selectedRestaurant.id}
                        title={`${selectedRestaurant.name} 메뉴 추가`}
                        restaurantId={selectedRestaurant.id}
                        token={token}
                        initialMenu={null}
                        onSaved={() => setMenuRevision((revision) => revision + 1)}
                    />
                </section>
            )}
            <PlaceManagementList title="맛집 목록" favoriteStatus={favoriteStatus}>
                {/* <label>
                    맛집 이름 검색
                    <input type="search" value={keyword} onChange={(event) => setKeyword(event.target.value)}  placeholder="맛집 이름을 입력하세요" />
                </label> */}
                <div role="search" aria-label="맛집 검색과 필터" className="place-filters">
                    <div className="place-filters__search">
                        <PlaceSearchInput
                            showClearButton
                            // label="맛집 이름 검색"
                            // placeholder="맛집 이름을 입력하세요"
                            label="맛집 이름 또는 주소 검색"
                            placeholder="예: 성수동"
                            value={keyword}
                            onChange={setKeyword}
                        />
                    </div>

                    <label>
                        음식 종류
                        <select
                            value={activeCategory}
                            onChange={(event) => setSelectedCategory(event.target.value)}
                        >
                            <option value="">전체</option>
                            {categories.map((category) => (
                                <option key={category} value={category}>
                                    {category}
                                </option>
                            ))}
                        </select>
                    </label>

                    <PlaceRegionFilter
                        regions={regions}
                        value={activeRegion}
                        onChange={setSelectedRegion}
                    />

                    {token && (
                        // <label>
                        //     <input
                        //         type="checkbox"
                        //         checked={favoritesOnly}
                        //         onChange={(event) => setFavoritesOnly(event.target.checked)}
                        //     />
                        //     즐겨찾기만 보기
                        // </label>
                        <FavoritesOnlyCheckbox checked={favoritesOnly} onChange={setFavoritesOnly} />
                    )}
                </div>

                {(searchText || activeRegion || activeCategory || showFavoritesOnly) &&
                    filteredRestaurants.length > 0 && (
                        <p>맛집 {filteredRestaurants.length}곳을 찾았어요.</p>
                    )}

                {error ? (
                    <p role="alert">{error}</p>
                ) : restaurants === null ? (
                    <p>맛집을 불러오는 중…</p>
                ) : restaurants.length === 0 ? (
                    <p>아직 등록된 맛집이 없어요.</p>
                ) : // ) : filteredRestaurants.length === 0 ? (
                //     <p>검색 결과가 없습니다.</p>
                showFavoritesOnly && favorites === null ? null : filteredRestaurants.length === 0 ? (
                    <p>
                        {showFavoritesOnly && !searchText && !activeCategory && !activeRegion
                            ? "즐겨찾기에 담은 맛집이 아직 없어요."
                            : "조건에 맞는 장소가 없어요."}
                    </p>
                ) : (
                    <ul className="place-list">
                        {/* {restaurants.map((restaurant) => ( */}
                        {filteredRestaurants.map((restaurant) => (
                            // <li key={restaurant.id}>
                            //     <button
                            //         type="button"
                            //         onClick={() => handleToggle(restaurant.id)}
                            //         aria-expanded={selectedId === restaurant.id}
                            //         >
                            //             {restaurant.name}
                            //         </button>

                            //         {selectedId === restaurant.id && (
                            //             // <RestaurantMenu restaurantId={restaurant.id} />
                            //             <div>
                            //                 <p>주소 {restaurant.address ?? "등록된 주소가 없어요."}</p>

                            //                 {/* {restaurant.image_url && (
                            //                     <img
                            //                         src={restaurant.image_url}
                            //                         alt={`${restaurant.name} 대표 사진`}
                            //                         style={{ maxWidth: "100%", height: "auto" }}
                            //                     />
                            //                 )} */}
                            //                 <PlaceDetails place={restaurant} />

                            //                 {isAdmin && (
                            //                     <RestaurantDeleteButton
                            //                         restaurant={restaurant}
                            //                         token={token}
                            //                         onDeleted={handleDeleted}
                            //                     />
                            //                 )}

                            //                 <h3>메뉴</h3>
                            //                 <RestaurantMenu restaurantId={restaurant.id} />
                            //             </div>
                            //         )}
                            // </li>

                            <RestaurantListItem
                                key={restaurant.id}
                                restaurant={restaurant}
                                menuRevision={menuRevision}
                                isOpen={expandedIds.includes(restaurant.id)}
                                onToggle={handleToggle}
                                favoriteButton={
                                    token && favorites !== null ? (
                                        <PlaceFavoriteButton
                                            endpoint={`/api/restaurants/${restaurant.id}/favorites`}
                                            token={token}
                                            isFavorite={favorites.some(
                                                (favorite) => favorite.restaurant_id === restaurant.id,
                                            )}
                                            onChanged={refreshFavorites}
                                        />
                                    ) : null
                                }
                            />
                        ))}
                    </ul>
                )}
            </PlaceManagementList>
        </div>
    );
}
