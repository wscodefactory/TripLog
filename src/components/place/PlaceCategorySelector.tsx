import { Icon } from "../ui/Icons";

export type PlaceCategory = "attractions" | "restaurants";

type PlaceCategorySelectorProps = {
    category: PlaceCategory;
    onChange: (category: PlaceCategory) => void;
};

export default function PlaceCategorySelector({
    category,
    onChange,
}: PlaceCategorySelectorProps) {
    return (
        <fieldset className="management-switch">
            <legend>장소 선택</legend>

            <label>
                <input
                    type="radio"
                    name="placeCategory"
                    checked={category === "attractions"}
                    onChange={() => onChange("attractions")}
                />
                <Icon name="pin" size={17} /> 관광지
            </label>

            <label>
                <input
                    type="radio"
                    name="placeCategory"
                    checked={category === "restaurants"}
                    onChange={() => onChange("restaurants")}
                />
                <Icon name="food" size={17} /> 맛집
            </label>
        </fieldset>
    );
}