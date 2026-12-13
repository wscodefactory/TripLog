import type { Restaurant } from "./Restaurant";
import PlaceDetail from "../explore/PlaceDetail";
import PlaceListSummary from "../../components/place/PlaceListSummary";
import PlaceToggleButton from "../../components/place/PlaceToggleButton";
import "../../style/place/PlaceListItem.css";
import type { ReactNode } from "react";

type RestaurantListItemProps = {
    favoriteButton: ReactNode;
    restaurant: Restaurant;
    menuRevision: number;
    isOpen: boolean;
    onToggle: (id: number) => void;
};

export default function RestaurantListItem({
    favoriteButton,
    restaurant,
    menuRevision,
    isOpen,
    onToggle,
}: RestaurantListItemProps) {
    return (
        <li>
            {/* <button
                type="button"
                onClick={() => onToggle(restaurant.id)}
                aria-expanded={isOpen}
            >
                {restaurant.name}
                <span aria-hidden="true">{isOpen ? "▲" : "▼"}</span>
            </button> */}
            <div className="place-list-item_actions">
                <PlaceToggleButton name={restaurant.name} isOpen={isOpen} onToggle={() => onToggle(restaurant.id)} />
                {favoriteButton}
            </div>

            {/* {restaurant.food_category && <p>{restaurant.food_category}</p>}
            {restaurant.address && <p>{restaurant.address}</p>} */}
            <PlaceListSummary category={restaurant.food_category} address={restaurant.address} />

            {isOpen && (
                <PlaceDetail
                    place={{ ...restaurant, kind: "restaurants", category: restaurant.food_category }}
                    embedded
                    menuRevision={menuRevision}
                />
            )}
        </li>
    );         
}
