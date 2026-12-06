import type { RouteTextKey } from "../../i18n/routeTranslations";
import { useLanguage } from "../../i18n/LanguageProvider";
import { useEffect, useRef, useState, type FormEvent } from "react";
import PlaceSearchInput from "../../components/place/PlaceSearchInput";

export type RoutePoint = {
    name: string;
    isCurrentLocation?: boolean;
    latitude: number;
    longitude: number;
};

type SearchFieldProps = {
    label: string;
    placeholder: string;
    initialPoint: RoutePoint | null;
    allowCurrentLocation?: boolean;
    onSelect: (point: RoutePoint | null) => void;
};

export default function RoutePointSearch({
    label,
    placeholder,
    initialPoint,
    allowCurrentLocation = false,
    onSelect,
}: SearchFieldProps) {
    const { t } = useLanguage();
    const [keyword, setKeyword] = useState(initialPoint?.name ?? "");
    const [results, setResults] = useState<kakao.maps.services.PlacesSearchResult>([]);
    const [message, setMessage] = useState<RouteTextKey | "">("");
    const displayKeyword = initialPoint?.isCurrentLocation ? t("currentLocation") : keyword;
    const requestId = useRef(0);

    useEffect(() => {
        return () => {
            // 교환하기 전 검색창에서 요청한 위치는 뒤늦게 도착해도 적용하지 않아요.
            requestId.current += 1;
        };
    }, []);

    function handleChange(value: string) {
        requestId.current += 1;
        setKeyword(value);
        setResults([]);
        setMessage("");
        onSelect(null);
    }

    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const query = displayKeyword.trim();
        if (!query) return;

        const id = ++requestId.current;
        setResults([]);

        if (typeof kakao === "undefined" || !kakao.maps) {
            setMessage("placeSearchUnavailable");
            return;
        }

        setMessage("searchingPlaces");

        kakao.maps.load(() => {
            if (id !== requestId.current) return;

            const places = new kakao.maps.services.Places();
            places.keywordSearch(query, (items, status) => {
                if (id !== requestId.current) return;

                if (status === kakao.maps.services.Status.OK) {
                    setResults(items);
                    setMessage("selectSearchResult");
                } else if (status === kakao.maps.services.Status.ZERO_RESULT) {
                    setMessage("noSearchResults");
                } else {
                    setMessage("placeSearchFailed");
                }
            });
        });
    }

    function selectPoint(point: RoutePoint) {
        requestId.current += 1;
        setKeyword(point.name);
        setResults([]);
        setMessage("");
        onSelect(point);
    }

    function handleSelect(item: kakao.maps.services.PlacesSearchResultItem) {
        selectPoint({
            name: item.place_name,
            latitude: Number(item.y),
            longitude: Number(item.x),
        });
    }

    function handleCurrentLocation() {
        const id = ++requestId.current;
        setResults([]);

        if (!navigator.geolocation) {
            setMessage("noGeolocation");
            return;
        }

        setMessage("locatingYou");
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                // 기다리는 동안 직접 선택한 출발지를 우선해요.
                if (id !== requestId.current) return;
                selectPoint({
                    name: "현재 위치",
                    isCurrentLocation: true,
                    latitude: coords.latitude,
                    longitude: coords.longitude,
                });
            },
            (error) => {
                if (id !== requestId.current) return;
                if (error.code === error.PERMISSION_DENIED) {
                    setMessage("locationPermission");
                } else {
                    setMessage("locationFailed");
                }
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    }

    return (
        <div>
            <form onSubmit={handleSearch}>
                <PlaceSearchInput
                    // showClearButton  // 검색창 안의 ×로 검색어를 지워요.
                    label={label}
                    placeholder={placeholder}
                    value={displayKeyword}
                    onChange={handleChange}
                />
                <button type="submit" disabled={!displayKeyword.trim()}>{t("searchButton")}</button>
            </form>

            {allowCurrentLocation && (
                <button type="button" onClick={handleCurrentLocation}>
                    {t("startHere")}
                </button>
            )}
            <p role="status">{message && t(message)}</p>

            {results.length > 0 && (
                // <ul>
                //     {results.map((item) => (
                //         <li key={item.id}>
                //             <button type="button" onClick={() => handleSelect(item)}>
                //                 {item.place_name} · {item.road_address_name || item.address_name}
                //             </button>
                //         </li>
                //     ))}
                // </ul>

                <div className="route-place-results" role="group" aria-label={t("resultsForField", { field: label })}>
                    {results.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelect(item)}
                        >
                            {item.place_name} · {item.road_address_name || item.address_name}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
