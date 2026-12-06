import { useState } from "react"
import type { FormEvent } from "react"
import type { Attraction } from "./Attraction"
import PlaceRegionInput from "../../components/place/PlaceRegionInput"

type AttractionFormProps = {
    token: string;
    initialAttraction: Attraction | null;
    // onCreated: (attraction: Attraction) => void;
    onSaved: (attraction: Attraction) => void;
};

// export default function AttractionForm( { token, onCreated }: AttractionFormProps) {
export default function AttractionForm( { token, initialAttraction, onSaved }: AttractionFormProps) {
    const [message, setMessage] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (isSaving) {
            return;
        }

        const form = event.currentTarget;
        const formData = new FormData(form);
        const name = String(formData.get("name") ?? "").trim();

        if (!name) {
            setMessage("장소 이름을 입력하세요.");
            return;
        }

        const attraction = {
            name,
            address: String(formData.get("address") ?? "").trim() || null,
            region: String(formData.get("region") ?? "").trim() || null,
            category: String(formData.get("category") ?? "").trim() || null,
            phone: String(formData.get("phone") ?? "").trim() || null,
            description: String(formData.get("description") ?? "").trim() || null,
            image_url: String(formData.get("image_url") ?? "").trim() || null,
        };

        setIsSaving(true);
        setMessage("");

        try {

            // const response = await fetch("/api/places", {
            //     method: "POST",
            const url = initialAttraction ? `/api/places/${initialAttraction.id}` : "/api/places";
            const response = await fetch(url, {
                method: initialAttraction ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(attraction),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message ?? "관광지 정보를 저장하지 못했어요.");
            }

            // onCreated(result);
            // form.reset();
            // setMessage(`등록 완료: ${result.name}`);

            onSaved(result);

            if (!initialAttraction) {
                form.reset();
            }

            setMessage(`관광지 ‘${result.name}’ ${initialAttraction ? "수정" : "등록"}을 마쳤어요.`);
        } catch (error) {
            setMessage(
                error instanceof Error ? error.message : "서버에 연결하지 못했어요."
            );
        } finally {
            setIsSaving(false);
        }
    }
        
    return (
        <section>
            {/* <h2>새 장소 등록</h2> */}
            <h2>{initialAttraction ? "관광지 수정" : "새 관광지 등록"}</h2>

            <form onSubmit={handleSubmit}>
                <p>
                    <label>
                        관광지 이름 (필수)
                        {/* <input name="name" type="text" required /> */}
                        <input name="name" type="text" defaultValue={initialAttraction?.name ?? ""} required />
                    </label>
                </p>
                <p>
                    <label>
                        주소
                        {/* <input name="address" type="text" /> */}
                        <input name="address" type="text" defaultValue={initialAttraction?.address ?? ""} />
                    </label>
                </p>
                
                <PlaceRegionInput defaultValue={initialAttraction?.region ?? ""} />

                <p>
                    <label>
                        관광지 종류
                        <input name="category" type="text" maxLength={50} placeholder="예 : 궁궐, 공원, 박물관" defaultValue={initialAttraction?.category ?? ""} />
                    </label>
                </p>
                <p>
                    <label>
                        전화번호
                        {/* <input name="phone" type="tel" /> */}
                        <input name="phone" type="tel" defaultValue={initialAttraction?.phone ?? ""} />
                    </label>
                </p>
                <p>
                    <label>
                        장소 소개
                        {/* <textarea name="description"></textarea> */}
                        <textarea name="description" defaultValue={initialAttraction?.description ?? ""}></textarea>
                    </label>
                </p>
                <p>
                    <label>
                        대표 사진 주소
                        <input name="image_url" type="url" defaultValue={initialAttraction?.image_url ?? ""} placeholder="사진 URL을 입력하세요"/>
                    </label>
                </p>

                <button type="submit" disabled={isSaving}>
                    {/* {isSaving ? "저장중..." : "등록"} */}
                    {isSaving ? "저장중…" : initialAttraction ? "수정" : "등록"}
                    </button>
                <p role="status">{message}</p>
            </form>
        </section>
    );
}
