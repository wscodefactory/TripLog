import type { RouteTextKey } from "../../i18n/routeTranslations";
import { useLanguage } from "../../i18n/useLanguage";
import { useJournalPlaces } from "../../i18n/useJournalPlaces";
import { useEffect, useRef, useState } from "react";
import PlaceSearchInput from "../../components/place/PlaceSearchInput";

export type RoutePoint = {
    name: string;
    address?: string;
    category?: string;
    walkingEntrance?: boolean;
    osmNodeId?: string;
    isCurrentLocation?: boolean;
    latitude: number;
    longitude: number;
};

type SearchFieldProps = {
    label: string;
    placeholder: string;
    initialPoint: RoutePoint | null;
    allowCurrentLocation?: boolean;
    appendStops?: boolean;
    onSelect: (point: RoutePoint | null) => void;
};

export default function RoutePointSearch({
    label,
    placeholder,
    initialPoint,
    allowCurrentLocation = false,
    appendStops = false,
    onSelect,
}: SearchFieldProps) {
    const { t, language } = useLanguage();
    const [keyword, setKeyword] = useState(initialPoint?.name ?? "");
    const [results, setResults] = useState<kakao.maps.services.PlacesSearchResult>([]);
    const labels = results.map(item => ({
        name: item.place_name,
        address: item.road_address_name || item.address_name,
    }));
    const placeText = useJournalPlaces(labels, appendStops ? language : "ko");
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
        if (!appendStops) onSelect(null);
    }

    function handleSearch() {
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
            if (!kakao.maps.services?.Places) {
                setMessage("placeSearchUnavailable");
                return;
            }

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
        setKeyword(appendStops ? "" : point.name);
        setResults([]);
        setMessage("");
        onSelect(point);
    }

    function handleSelect(item: kakao.maps.services.PlacesSearchResultItem) {
        selectPoint({
            name: item.place_name,
            address: item.road_address_name || item.address_name,
            category: item.category_name,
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
            error => {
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

    const fields = (
        <>
            <PlaceSearchInput
                label={label}
                placeholder={placeholder}
                value={displayKeyword}
                onChange={handleChange}
            />
            <button
                type={appendStops ? "button" : "submit"}
                onClick={appendStops ? handleSearch : undefined}
                disabled={!displayKeyword.trim()}
            >
                {t("searchButton")}
            </button>
        </>
    );

    return (
        <div>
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

            {allowCurrentLocation && (
                <button type="button" onClick={handleCurrentLocation}>
                    {t("startHere")}
                </button>
            )}
            <p role="status">{message && t(message)}</p>

            {results.length > 0 && (
                <div
                    className="route-place-results"
                    role="group"
                    aria-label={t("resultsForField", { field: label })}
                >
                    {results.map((item, index) => {
                        const { name, address } = placeText.display(labels[index]);
                        return (
                            <button key={item.id} type="button" onClick={() => handleSelect(item)}>
                                {name}
                                {address && ` · ${address}`}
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
