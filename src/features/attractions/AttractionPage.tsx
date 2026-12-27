import PlaceManagementList from "../../components/place/PlaceManagementList";
// 서버에서 장소 목록 가져옴
import { useEffect, useState } from "react";
import type { Attraction } from "./Attraction";
import AttractionList from "./AttractionList";
import AttractionRegistration from "./AttractionRegistration";
import { useAdminSession } from "../auth/useAdminSession";
// import AttractionFavoriteButton from "./AttractionFavoriteButton";
import PlaceFavoriteButton from "../../components/place/PlaceFavoriteButton";
import { usePlaceFavorites } from "../../components/place/usePlaceFavorites";

type AttractionFavorite = {
    attraction_id: number;
    created_at: string;
};

export default function AttractionPage({initialId}:{initialId?:number}) {
    const [attractions, setAttractions] = useState<Attraction[] | null>(null);
    const [error, setError] = useState("");
    const { token } = useAdminSession();
    const { favorites, favoritesError, refreshFavorites } = usePlaceFavorites<AttractionFavorite>(
        token,
        "/api/places/favorites",
    );
    useEffect(() => {
        const controller = new AbortController();

        async function loadAttractions() {
            try {
                const response = await fetch("/api/places", {
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error("관광지 목록을 불러오지 못했어요.");
                }

                const data: Attraction[] = await response.json();
                setAttractions(data);
            } catch (err) {
                if (controller.signal.aborted) return;
                setError(err instanceof Error ? err.message : "관광지 목록을 불러오지 못했어요.");
            }
        }

        loadAttractions();
        return () => controller.abort();
    }, []);

    const favoriteIds =
        favorites === null ? null : new Set(favorites.map((favorite) => favorite.attraction_id));

    const favoriteStatus = token
        ? favoritesError ||
          (favorites === null ? "즐겨찾기를 불러오는 중…" : `내 즐겨찾기 ${favorites.length}곳`)
        : "";

    return (
        <div className="management-workspace">
            {attractions && !error && (
                <AttractionRegistration
                    // onCreated={(savedAttraction) => {
                    //     setAttractions((current) => [...(current ?? []), savedAttraction]);
                    // }}
                    initialId={initialId}
                    attractions={attractions}
                    onDeleted={(deletedId) => {
                        setAttractions((current) =>
                            (current ?? []).filter((attraction) => attraction.id !== deletedId),
                        );

                        refreshFavorites();
                    }}
                    onSaved={(savedAttraction) => {
                        setAttractions((current) => {
                            const list = current ?? [];
                            const exists = list.some(
                                (attraction) => attraction.id === savedAttraction.id,
                            );

                            if (!exists) {
                                return [...list, savedAttraction];
                            }

                            return list.map((attraction) => {
                                return attraction.id === savedAttraction.id
                                    ? savedAttraction
                                    : attraction;
                            });
                        });
                    }}
                />
            )}
            <PlaceManagementList title="관광지 목록" favoriteStatus={favoriteStatus}>
                {error ? (
                    <p role="alert">{error}</p>
                ) : attractions === null ? (
                    <p>관광지를 불러오는 중…</p>
                ) : (
                    <AttractionList
                        attractions={attractions}
                        isLoggedIn={Boolean(token)}
                        favoriteIds={favoriteIds}
                        renderFavoriteButton={(attractionId) => {
                            if (!token || !favoriteIds || favoritesError) return null;

                            return (
                                // <AttractionFavoriteButton
                                //     attractionId={attractionId}
                                <PlaceFavoriteButton
                                    endpoint={`/api/places/${attractionId}/favorites`}
                                    token={token}
                                    isFavorite={favoriteIds.has(attractionId)}
                                    onChanged={refreshFavorites}
                                />
                            );
                        }}
                    />
                )}
            </PlaceManagementList>
        </div>
    );
}
