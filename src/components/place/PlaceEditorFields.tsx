import RestaurantHoursFields from "../../features/restaurants/hours/RestaurantHoursFields";
import { attractionCategories } from "../../../shared/attractionCategories.js";
import { restaurantCategories } from "../../../shared/restaurantCategories.js";
import PlaceRegionInput from "./PlaceRegionInput";
import PlacePhotoInput from "./PlacePhotoInput";
import type { Attraction } from "../../features/attractions/Attraction";
import type { Restaurant } from "../../features/restaurants/Restaurant";
import { useState, type FormEvent } from "react";

type Props = (
    | { kind: "attractions"; place: Attraction | null }
    | { kind: "restaurants"; place: Restaurant | null }
) & {
    isSaving: boolean;
    message: string;
    onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<true | undefined>;
};

export default function PlaceEditorFields(props: Props) {
    const { place, isSaving, message, onSubmit } = props;
    const [photoRevision, setPhotoRevision] = useState(0);
    const photos = place?.image_urls?.length ? place.image_urls : place?.image_url ? [place.image_url] : [];
    const isAttraction = props.kind === "attractions";
    const label = isAttraction ? "관광지" : "맛집";
    const categoryLabel = isAttraction ? "관광지 종류" : "음식 종류";
    const categories = isAttraction ? attractionCategories : restaurantCategories;
    const savedCategory = props.kind === "attractions" ? props.place?.category : props.place?.food_category;

    return (
        <form className="place-editor-form" onSubmit={async event => {
            if (await onSubmit(event)) setPhotoRevision(value => value + 1);
        }}>
            <label className="full-field">
                {label} 이름 (필수)
                <input name="name" defaultValue={place?.name ?? ""} required />
            </label>
            <label className="full-field">
                주소
                <input name="address" defaultValue={place?.address ?? ""} />
            </label>
            <PlaceRegionInput defaultValue={place?.region ?? ""} />
            <label>
                {categoryLabel} (필수)
                <select
                    name={isAttraction ? "category" : "food_category"}
                    defaultValue={savedCategory && categories.includes(savedCategory) ? savedCategory : ""}
                    required
                >
                    <option value="" disabled>{categoryLabel}를 선택해 주세요</option>
                    {categories.map(category => (
                        <option key={category} value={category}>{category}</option>
                    ))}
                </select>
            </label>
            <label className="full-field">
                전화번호
                <input name="phone" type="tel" defaultValue={place?.phone ?? ""} />
            </label>
            {props.kind === "attractions" ? (
                <>
                    <label className="full-field">
                        운영시간
                        <textarea name="opening_hours" rows={3} defaultValue={props.place?.opening_hours ?? ""} />
                    </label>
                    <label className="full-field">
                        휴무일
                        <textarea name="closed_days" rows={2} defaultValue={props.place?.closed_days ?? ""} />
                    </label>
                </>
            ) : (
                <RestaurantHoursFields
                    key={photoRevision}
                    hours={props.place?.business_hours ?? null}
                    disabled={isSaving}
                />
            )}
            <label className="full-field">
                {label} 소개
                <textarea name="description" rows={3} defaultValue={place?.description ?? ""} />
            </label>
            <div className="full-field place-editor-photo">
                <PlacePhotoInput key={photoRevision} photos={photos} isSaving={isSaving} />
            </div>
            <div className="full-field place-editor-footer">
                <button type="submit" className="primary" disabled={isSaving}>
                    {isSaving ? "저장 중…" : `${label} ${place ? "수정" : "등록"}`}
                </button>
                <p role="status">{message}</p>
            </div>
        </form>
    );
}
