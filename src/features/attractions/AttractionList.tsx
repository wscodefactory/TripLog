// 배열을 장소 항목으로 바꿈
import { useState } from "react";
import type { Attraction } from "./Attraction";
import AttractionListItem from "./AttractionListItem";
import PlaceSearchInput from "../../components/place/PlaceSearchInput";
import "../../style/PlaceFilters.css";
import PlaceRegionFilter from "../../components/place/PlaceRegionFilter";
import { getFilterOptions } from "../../utils/getFilterOptions";
import { matchesPlaceSearch } from "../../utils/matchesPlaceSearch";
import type { ReactNode } from "react";
import FavoritesOnlyCheckbox from "../../components/place/FavoritesOnlyCheckbox";

type AttractionListProps = {
    attractions: Attraction[];
    isLoggedIn: boolean;
    favoriteIds: Set<number> | null;
    renderFavoriteButton: (attractionId: number) => ReactNode;
};

export default function AttractionList({ 
    attractions, isLoggedIn, favoriteIds, renderFavoriteButton 
}: AttractionListProps) {

    const [keyword, setKeyword] = useState('');
    const [selectedCategory, setSelectedCategory] = useState("");
    const [selectedRegion, setSelectedRegion] = useState("");
    const [favoritesOnly, setFavoritesOnly] = useState(false);
    const showFavoritesOnly = isLoggedIn && favoritesOnly;

    const searchText = keyword.trim().toLowerCase();
    const words = searchText ? searchText.split(/\s+/) : [];

    const categories = getFilterOptions(attractions.map((attraction) => attraction.category));
    const regions = getFilterOptions(attractions.map((attraction) => attraction.region));
    const activeCategory = categories.includes(selectedCategory) ? selectedCategory : "";
    const activeRegion = regions.includes(selectedRegion) ? selectedRegion : "";

    const filteredAttractions = attractions.filter((attraction) => {
        // return attraction.name.toLowerCase().includes(searchText);
        // const name = attraction.name.toLowerCase();
        // const address = (attraction.address ?? "").toLowerCase();
        
        // return name.includes(searchText) || address.includes(searchText);3

        if (activeRegion && attraction.region !== activeRegion) {
            return false;
        }
        
        if (activeCategory && attraction.category !== activeCategory) {
            return false;
        }

        if (showFavoritesOnly && !favoriteIds?.has(attraction.id)) {
            return false;
        }
        
        return matchesPlaceSearch(attraction, words);
    });
    
    if (attractions.length === 0) {
        return <p>아직 등록된 관광지가 없어요.</p>
    }
    
    return (
        <section aria-label="관광지 검색과 목록">
            {/* <label>
                장소 이름 검색
                <input
                    type="search"
                    value={keyword}
                    onChange={(event) => setKeyword(event.target.value)}
                    placeholder="예: 경복궁"
                />
            </label> */}
            <div role="search" aria-label="관광지 검색과 필터" className="place-filters">
                <div className="place-filters__search">
                    <PlaceSearchInput
                        showClearButton
                        // label="장소 이름 검색"
                        // placeholder="예: 경복궁"
                        label="관광지 이름 또는 주소 검색"
                        placeholder="예: 경복궁, 서울특별시 종로구 사직로 161"
                        value={keyword}
                        onChange={setKeyword}
                    />
                </div>

                <label>
                    관광지 종류
                    <select value={activeCategory} onChange={(event) => setSelectedCategory(event.target.value)}>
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

                {isLoggedIn && (
                    // <label>
                    //     <input
                    //         type="checkbox"
                    //         checked={favoritesOnly}
                    //         onChange={(event) => setFavoritesOnly(event.target.checked)}
                    //     />
                    //     즐겨찾기만 보기
                    // </label>
                    <FavoritesOnlyCheckbox
                        checked={favoritesOnly}
                        onChange={setFavoritesOnly}
                    />
                )}
            </div>

            {(searchText || activeRegion || activeCategory || showFavoritesOnly) && filteredAttractions.length > 0 && (
                <p>관광지 {filteredAttractions.length}곳을 찾았어요.</p>
            )}

            {filteredAttractions.length === 0 ? (
                // <p>검색 결과가 없습니다.</p>
                showFavoritesOnly && favoriteIds === null ? null : (
                    <p>
                        {showFavoritesOnly && !searchText && !activeCategory && !activeRegion
                            ? "즐겨찾기에 담은 관광지가 아직 없어요."
                            : "조건에 맞는 장소가 없어요."}
                    </p>
                )
            ) : (
                <ul className="place-list">
                    {filteredAttractions.map((attraction) => (
                        <AttractionListItem
                            key={attraction.id}
                            attraction={attraction}
                            favoriteButton={renderFavoriteButton(attraction.id)}
                        />
                    ))}
                </ul>
            )}
        </section>
    );
}
