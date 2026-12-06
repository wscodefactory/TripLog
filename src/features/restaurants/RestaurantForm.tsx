import { useState, type FormEvent } from "react";
// import type { Restaurant } from "./RestaurantList";
import type { Restaurant } from "./Restaurant";
import PlaceRegionInput from "../../components/place/PlaceRegionInput";

type RestaurantFormProps = {
    token: string;
    // onCreated: (restaurant: Restaurant) => void;
    initialRestaurant: Restaurant | null;
    onSaved: (restaurant: Restaurant) => void;
};

// export default function RestaurantForm({ token, onCreated }: RestaurantFormProps) {
export default function RestaurantForm({ token, initialRestaurant, onSaved }: RestaurantFormProps) {
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;

        const form = event.currentTarget;
        const formData = new FormData(form);
        const name = String(formData.get("name") ?? "").trim();

        if (!name) {
            setMessage("식당 이름을 입력하세요.");
            return;
        }

        const restaurant = {
            name,
            address: String(formData.get("address") ?? "").trim() || null,
            region: String(formData.get("region") ?? "").trim() || null,
            food_category: String(formData.get("food_category") ?? "").trim() || null,
            phone: String(formData.get("phone") ?? "").trim() || null,
            description: String(formData.get("description") ?? "").trim() || null,
            image_url: String(formData.get("image_url") ?? "").trim() || null,
        };
        
        setIsSaving(true);
        setMessage("");

        try {
            const url = initialRestaurant ? `/api/restaurants/${initialRestaurant.id}` : "/api/restaurants";
                
            // const response = await fetch("/api/restaurants", {
            //     method: "POST",
            const response = await fetch(url, {
                method: initialRestaurant ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(restaurant),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message ?? "맛집 정보를 저장하지 못했어요.");
            }

            // onCreated(result);
            // form.reset();
            // setMessage(`${result.name} 등록을 완료했습니다.`);

            onSaved(result);
            if (!initialRestaurant) {
                form.reset();
            }

            setMessage(initialRestaurant ? "맛집 정보를 수정했어요." : "새 맛집을 등록했어요.");
        } catch (err) {
            setMessage(err instanceof Error ? err.message : "맛집 정보를 저장하지 못했어요.");
        } finally {
            setIsSaving(false);
        }   
    }

    return (
        <form onSubmit={handleSubmit}>
            {/* <h3>새 맛집 등록</h3> */}
            <h3>
                {initialRestaurant ? "맛집 정보 수정" : "새 맛집 등록"}
            </h3>

            {/* <p><label>맛집 이름 (필수) <input name="name" required /></label></p> */}
            <p>
                <label>
                    맛집 이름 (필수) 
                    <input name="name" defaultValue={initialRestaurant?.name ?? ""} required />
                </label>
            </p>
            {/* <p><label>주소 <input name="address" /></label></p> */}
            <p>
                <label>
                    주소
                    <input name="address" defaultValue={initialRestaurant?.address ?? ""} />
                </label>
            </p>

            <PlaceRegionInput defaultValue={initialRestaurant?.region ?? ""} />

            <p>
                <label>
                    음식 종류
                    <input name="food_category" type="text" maxLength={50} placeholder="예 : 한식, 중식, 일식" defaultValue={initialRestaurant?.food_category ?? ""} />
                </label>
            </p>
            {/* <p><label>전화번호 <input name="phone" /></label></p> */}
            <p>
                <label>
                    전화번호
                    <input name="phone" type="tel" defaultValue={initialRestaurant?.phone ?? ""} />
                </label>
            </p>
            {/* <p><label>맛집 소개 <textarea name="description" /></label></p> */}
            <p>
                <label>
                    맛집 소개
                    <textarea name="description" defaultValue={initialRestaurant?.description ?? ""} />
                </label>
            </p>
            <p>
                <label>
                    대표 사진 주소
                    <input name="image_url" type="url" defaultValue={initialRestaurant?.image_url ?? ""} placeholder="사진 URL을 입력하세요"/>
                </label>
            </p>

            <button type="submit" disabled={isSaving}>
                {/* {isSaving ? "등록 중..." : "맛집 등록"} */}
                {isSaving ? "저장 중…" : initialRestaurant ? "맛집 정보 수정" : "맛집 등록"}
            </button>
            <p role="status">{message}</p>
        </form>
    );
}