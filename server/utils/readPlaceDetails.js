import { validateCoordinates } from "./validateCoordinates.js";

// 빠진 필드는 수정 대상에서 빼고, 입력을 지운 필드는 null로 저장해요.
export function readPlaceDetails(body, categoryKey) {
    const { latitude, longitude, image_url } = body;
    const error = validateCoordinates(latitude, longitude);
    if (error) return { error };

    const details = {};
    if (body.previous_image_url != null && typeof body.previous_image_url !== "string") {
        return { error: "기존 사진 주소를 확인해 주세요." };
    }
    if (latitude !== undefined) details.latitude = latitude;
    if (longitude !== undefined) details.longitude = longitude;

    const categoryLabel = categoryKey === "food_category" ? "음식 종류" : "관광지 종류";
    for (const [key, label] of [["region", "지역"], [categoryKey, categoryLabel]]) {
        const value = body[key];
        if (value === undefined) continue;
        if (value !== null && typeof value !== "string") {
            return { error: `${label} 입력란에 글자를 입력해 주세요.` };
        }
        const text = value?.trim() || null;
        if (text && [...text].length > 50) {
            return { error: `${label} 입력란에는 50자까지 쓸 수 있어요.` };
        }
        details[key] = text;
    }

    if (image_url !== undefined) {
        if (image_url !== null && typeof image_url !== "string") {
            return { error: "사진 주소를 확인해 주세요." };
        }
        details.image_url = image_url?.trim() || null;
    }
    return { details };
}
