import { auth } from "../features/auth/useAdminSession";

export const placePhotoAccept = ".jpg,.png";

async function uploadPlacePhoto(file: File) {
    const name = file.name.toLowerCase();
    const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const isJpg = name.endsWith(".jpg") && file.type === "image/jpeg"
        && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    const pngHeader = [137, 80, 78, 71, 13, 10, 26, 10];
    const isPng = name.endsWith(".png") && file.type === "image/png"
        && pngHeader.every((byte, index) => header[index] === byte);

    if (!isJpg && !isPng) {
        throw new Error("JPG 또는 PNG 사진만 올릴 수 있어요.");
    }

    const extension = isJpg ? "jpg" : "png";
    const path = `${crypto.randomUUID()}.${extension}`;
    const bucket = auth.storage.from("place-photos");

    const { error } = await bucket.upload(path, file, { contentType: file.type });
    if (error) throw error;

    return { path, url: bucket.getPublicUrl(path).data.publicUrl };
}

export async function savePlaceWithPhoto(
    endpoint: string,
    method: "POST" | "PUT",
    token: string,
    place: { image_url: string | null },
    formData: FormData,
) {
    const file = formData.get("photo");
    const removePhoto = method === "PUT" && formData.has("remove_photo");
    const uploaded = !removePhoto && file instanceof File && file.name ? await uploadPlacePhoto(file) : null;
    let imageUrl = method === "POST" ? place.image_url : undefined;
    if (removePhoto) imageUrl = null;
    if (uploaded) imageUrl = uploaded.url;
    let response: Response;
    try {
        response = await fetch(endpoint, {
            method,
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({
                ...place,
                image_url: imageUrl,
                previous_image_url: method === "PUT" && imageUrl !== undefined ? place.image_url : undefined,
            }),
        });
    } catch {
        // 응답만 유실됐을 수 있으므로 저장된 장소의 사진을 지우지 않아요.
        throw new Error("저장 결과를 확인할 수 없어요. 장소 목록을 새로고침해 주세요.");
    }

    if (response.ok) return response.json();

    const result = await response.json().catch(() => null);
    if (response.status >= 500 && typeof result?.message !== "string") {
        throw new Error("저장 결과를 확인할 수 없어요. 장소 목록을 새로고침해 주세요.");
    }
    const message = result?.message ?? "장소 정보를 저장하지 못했어요.";
    if (uploaded) {
        const bucket = auth.storage.from("place-photos");
        const removed = await bucket.remove([uploaded.path]).catch(() => null);
        if (removed?.error || !removed?.data?.length) {
            throw new Error(`${message} 업로드한 사진을 정리하지 못했어요.`);
        }
    }
    throw new Error(message);
}
