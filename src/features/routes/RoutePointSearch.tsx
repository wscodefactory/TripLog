import { useEffect, useRef, useState, type FormEvent } from "react";
import PlaceSearchInput from "../../components/place/PlaceSearchInput";

export type RoutePoint = {
    name: string;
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
    const [keyword, setKeyword] = useState(initialPoint?.name ?? "");
    const [results, setResults] = useState<kakao.maps.services.PlacesSearchResult>([]);
    const [message, setMessage] = useState("");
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
        const query = keyword.trim();
        if (!query) return;

        const id = ++requestId.current;
        setResults([]);

        if (typeof kakao === "undefined" || !kakao.maps) {
            setMessage("카카오 장소 검색을 불러오지 못했어요.");
            return;
        }

        setMessage("검색 중이에요.");

        kakao.maps.load(() => {
            if (id !== requestId.current) return;

            const places = new kakao.maps.services.Places();
            places.keywordSearch(query, (items, status) => {
                if (id !== requestId.current) return;

                if (status === kakao.maps.services.Status.OK) {
                    setResults(items);
                    setMessage("목록에서 장소를 선택해 주세요.");
                } else if (status === kakao.maps.services.Status.ZERO_RESULT) {
                    setMessage("검색 결과가 없어요.");
                } else {
                    setMessage("장소를 검색하지 못했어요. 다시 시도해 주세요.");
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
            setMessage("이 브라우저에서는 현재 위치를 확인할 수 없어요. 출발지를 검색해 주세요.");
            return;
        }

        setMessage("현재 위치를 확인하고 있어요.");
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                // 기다리는 동안 직접 선택한 출발지를 우선해요.
                if (id !== requestId.current) return;
                selectPoint({
                    name: "현재 위치",
                    latitude: coords.latitude,
                    longitude: coords.longitude,
                });
            },
            (error) => {
                if (id !== requestId.current) return;
                if (error.code === error.PERMISSION_DENIED) {
                    setMessage("위치 권한을 허용하거나 출발지를 직접 검색해 주세요.");
                } else {
                    setMessage("현재 위치를 찾지 못했어요. 다시 시도하거나 출발지를 검색해 주세요.");
                }
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    }

    return (
        <div>
            <form onSubmit={handleSearch}>
                <PlaceSearchInput
                    label={label}
                    placeholder={placeholder}
                    value={keyword}
                    onChange={handleChange}
                />
                <button type="submit" disabled={!keyword.trim()}>검색</button>
            </form>

            {allowCurrentLocation && (
                <button type="button" onClick={handleCurrentLocation}>
                    현재 위치에서 출발
                </button>
            )}
            <p role="status">{message}</p>

            {results.length > 0 && (
                <ul>
                    {results.map((item) => (
                        <li key={item.id}>
                            <button type="button" onClick={() => handleSelect(item)}>
                                {item.place_name} · {item.road_address_name || item.address_name}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
