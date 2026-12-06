import type { Restaurant } from "./Restaurant";
import PlaceDetails from "../../components/place/PlaceDetails";
import PlaceListSummary from "../../components/place/PlaceListSummary";
import PlaceToggleButton from "../../components/place/PlaceToggleButton";
import "../../style/PlaceListItem.css";
import RestaurantMenu from "./RestaurantMenu";
import RestaurantDeleteButton from "./RestaurantDeleteButton";
import type { ReactNode } from "react";

type RestaurantListItemProps = {
    favoriteButton: ReactNode;
    restaurant: Restaurant;
    isOpen: boolean;
    isAdmin: boolean;
    token: string;
    onToggle: (id: number) => void;
    onDeleted: (id: number) => void;
};

export default function RestaurantListItem({
    favoriteButton,
    restaurant,
    isOpen,
    isAdmin,
    token,
    onToggle,
    onDeleted,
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
                <div>
                    {/* <p>주소 {restaurant.address ?? "등록된 주소가 없어요."}</p>
                    {restaurant.food_category && (<p>음식 종류 {restaurant.food_category}</p>)} */}
                    
                    {!restaurant.address && <p>등록된 주소가 없어요.</p>}
                    <PlaceDetails place={restaurant} />

                    {isAdmin && (
                        <RestaurantDeleteButton
                            restaurant={restaurant}
                            token={token}
                            onDeleted={onDeleted}
                        />
                    )}  

                    <h3>메뉴</h3>      
                    <RestaurantMenu restaurantId={restaurant.id} />
                </div>
            )}
        </li>
    );         
}
