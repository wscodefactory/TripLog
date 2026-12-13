import { auth } from "../../features/auth/useAdminSession";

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

    export async function uploadPlacePhotos(files: File[]) {
        const uploaded: { path: string; url: string }[] = [];

        try {
            for (const file of files) {
                const photo = await uploadPlacePhoto(file);
                uploaded.push(photo);
            }

            return uploaded;
        } catch (error) {
            if (uploaded.length > 0) {
                const paths = uploaded.map(photo => photo.path);
                const bucket = auth.storage.from("place-photos");
                const removed = await bucket.remove(paths).catch(() => null);

                if (removed?.error || removed?.data?.length !== paths.length) {
                    throw new Error("사진 업로드에 실패했고, 먼저 올릴 파일의 정리를 확인하지 못했습니다.");
                }
            }
            throw error;
        }
    }

// export async function savePlaceWithPhoto(
//     endpoint: string,
//     method: "POST" | "PUT",
//     token: string,
//     place: { image_url: string | null },
//     formData: FormData,
// ) {
//     // const file = formData.get("photo");
//     const files = formData.getAll("photo").filter((value): value is File => value instanceof File && value.name !== "");
//     const file = files[0];

//     const removePhoto = method === "PUT" && formData.has("remove_photo");
//     const uploaded = !removePhoto && file instanceof File && file.name ? await uploadPlacePhoto(file) : null;
//     let imageUrl = method === "POST" ? place.image_url : undefined;
//     if (removePhoto) imageUrl = null;
//     if (uploaded) imageUrl = uploaded.url;
//     let response: Response;
//     try {
//         response = await fetch(endpoint, {
//             method,
//             headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
//             body: JSON.stringify({
//                 ...place,
//                 image_url: imageUrl,
//                 previous_image_url: method === "PUT" && imageUrl !== undefined ? place.image_url : undefined,
//             }),
//         });
//     } catch {
//         // 응답만 유실됐을 수 있으므로 저장된 장소의 사진을 지우지 않아요.
//         throw new Error("저장 결과를 확인할 수 없어요. 장소 목록을 새로고침해 주세요.");
//     }

//     if (response.ok) return response.json();

//     const result = await response.json().catch(() => null);
//     if (response.status >= 500 && typeof result?.message !== "string") {
//         throw new Error("저장 결과를 확인할 수 없어요. 장소 목록을 새로고침해 주세요.");
//     }
//     const message = result?.message ?? "장소 정보를 저장하지 못했어요.";
//     if (uploaded) {
//         const bucket = auth.storage.from("place-photos");
//         const removed = await bucket.remove([uploaded.path]).catch(() => null);
//         if (removed?.error || !removed?.data?.length) {
//             throw new Error(`${message} 업로드한 사진을 정리하지 못했어요.`);
//         }
//     }
//     throw new Error(message);
// }
export async function savePlaceWithPhoto(
    endpoint: string,
    method: "POST" | "PUT",
    token: string,
    place: { image_url: string | null; previous_image_urls?: string[] },
    formData: FormData
) {
    const files = formData.getAll("photo").filter((value): value is File => value instanceof File && value.name !== "");

    const editing = method === "PUT";
    const removeAll = editing && formData.has("remove_photo");
    const removedUrls = new Set(formData.getAll("remove_photo_url"));
    const photosChanged = files.length > 0 || removeAll || removedUrls.size > 0;
    const previousUrls = place.previous_image_urls;

    if (editing && photosChanged && !Array.isArray(previousUrls)) {
        throw new Error("기존 사진 목록을 불러오지 못했습니다. 새로고침 후 다시 시도해주세요.")
    }

    const existingUrls = previousUrls?.length ? previousUrls : place.image_url ? [place.image_url] : [];

    const uploaded = await uploadPlacePhotos(files);
    const keptUrls = removeAll ? [] : existingUrls.filter(url => !removedUrls.has(url));
    const nextUrls = [...keptUrls, ...uploaded.map(photo => photo.url)];

    let response: Response;
    try {
        response = await fetch(endpoint, {
            method,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                ...place,
                image_url: undefined,
                image_urls: !editing || photosChanged ? nextUrls : undefined,
                previous_image_url: editing && photosChanged ? place.image_url : undefined,
                previous_image_urls: editing && photosChanged ? previousUrls : undefined,
            }),
        });
    } catch {
        throw new Error("저장 결과를 확인할 수 없어요. 장소 목록을 새로고침해 주세요.");
    }

    if (response.ok) return response.json();

    const result = await response.json().catch(() => null);
    const message = result?.message ?? "장소 정보를 저장하지 못했어요.";

    const rejected = [400, 401, 403, 404, 409, 422].includes(response.status);
    if (rejected && uploaded.length > 0) {
        const paths = uploaded.map(photo => photo.path);
        const bucket = auth.storage.from("place-photos");
        const removed = await bucket.remove(paths).catch(() => null);

        if (removed?.error || removed?.data?.length !== paths.length) {
            throw new Error(`${message} 업로드한 사진을 정리하지 못했어요.`);
        }
    }

    throw new Error(message);
}
