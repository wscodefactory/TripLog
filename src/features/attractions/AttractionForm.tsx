import PlaceEditorFields from "../../components/place/PlaceEditorFields";
import { useState, type FormEvent } from "react";
import type { Attraction } from "./Attraction";
import { savePlaceWithPhoto } from "../../utils/place/uploadPlacePhoto";

type AttractionFormProps = {
    token: string;
    initialAttraction: Attraction | null;
    // onCreated: (attraction: Attraction) => void;
    onSaved: (attraction: Attraction) => void;
};

// export default function AttractionForm( { token, onCreated }: AttractionFormProps) {
export default function AttractionForm({ token, initialAttraction, onSaved }: AttractionFormProps) {
    const [message, setMessage] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<true | undefined> {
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
            opening_hours: String(formData.get("opening_hours") ?? "").trim() || null,
            closed_days: String(formData.get("closed_days") ?? "").trim() || null,
            description: String(formData.get("description") ?? "").trim() || null,
            image_url: initialAttraction?.image_url ?? null,
            previous_image_urls: initialAttraction?.image_urls,
        };

        setIsSaving(true);
        setMessage("");

        try {
            const url = initialAttraction ? `/api/places/${initialAttraction.id}` : "/api/places";
            const result: Attraction & { warning?: string } = await savePlaceWithPhoto(
                url,
                initialAttraction ? "PUT" : "POST",
                token,
                attraction,
                formData,
            );

            // onCreated(result);
            // form.reset();
            // setMessage(`등록 완료: ${result.name}`);

            onSaved(result);

            if (!initialAttraction) {
                form.reset();
            }

            setMessage(
                result.warning ??
                    `관광지 ‘${result.name}’ ${initialAttraction ? "수정" : "등록"}을 마쳤어요.`,
            );
            return true;
            // } catch (error) {
            //     setMessage(
            //         error instanceof Error ? error.message : "서버에 연결하지 못했어요."
            //     );
            // } finally {
            //     setIsSaving(false);
            // }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "서버에 연결하지 못했습니다.";
            window.alert(errorMessage);
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <PlaceEditorFields
            kind="attractions"
            place={initialAttraction}
            isSaving={isSaving}
            message={message}
            onSubmit={handleSubmit}
        />
    );
}
