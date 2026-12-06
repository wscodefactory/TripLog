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
        <fieldset>
            <legend>장소 선택</legend>

            <label>
                <input
                    type="radio"
                    name="placeCategory"
                    checked={category === "attractions"}
                    onChange={() => onChange("attractions")}
                />
                관광지
            </label>

            <label>
                <input
                    type="radio"
                    name="placeCategory"
                    checked={category === "restaurants"}
                    onChange={() => onChange("restaurants")}
                />
                맛집
            </label>
        </fieldset>
    );
}