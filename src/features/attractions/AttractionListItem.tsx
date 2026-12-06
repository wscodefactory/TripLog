// 장소 표시
import { useState } from "react";
import type { Attraction } from "./Attraction";
import PlaceDetails from "../../components/place/PlaceDetails";
import PlaceListSummary from "../../components/place/PlaceListSummary";
import PlaceToggleButton from "../../components/place/PlaceToggleButton";
import ReviewSection from "../reviews/ReviewSection";
import type { ReactNode } from "react";

type AttractionListItemProps = {
    attraction: Attraction;
    favoriteButton: ReactNode;
};

export default function AttractionListItem({ 
    attraction, 
    favoriteButton 
}: AttractionListItemProps) {
    const { name, address, category } = attraction;
    const [isOpen, setIsOpen] = useState(false);

    function handleToggle() {
        setIsOpen((previous) => !previous);
    }

    return (
        <li>
            {/* <button type="button" onClick={handleToggle} aria-expanded={isOpen}>
                {name}
                <span aria-hidden="true">{isOpen ? "▲" : "▼"}</span>
            </button> */}
            <div className="place-list-item_actions">
                <PlaceToggleButton name={name} isOpen={isOpen} onToggle={handleToggle} />
                {favoriteButton}
            </div>
            
            {/* {category && <p>{category}</p>}
            {address && <p>{address}</p>} */}
            <PlaceListSummary category={category} address={address} />    

            {/* {isOpen && (
                <>
                    {attraction.image_url && (
                        <img
                            src={attraction.image_url}
                            alt={`${name} 대표 사진`}
                            style={{ maxWidth: "100%", height: "auto" }}
                        />
                    )}

                    <PlaceDetails place={attraction} />
                </>
            )} */}
            {/* {isOpen && <PlaceDetails place={attraction} />} */}
            {isOpen && (
                <>
                    {/* {attraction.category  && <p>관광지 종류: {attraction.category}</p>} */}
                    <PlaceDetails place={attraction} />
                    <ReviewSection attractionId={attraction.id} />
                </>
            )}
        </li>
    )
}
