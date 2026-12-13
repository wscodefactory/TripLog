import { getUserClient } from "../config/dbConnect.js";

const bucketName = "place-photos";

function getPhotoPath(imageUrl, bucket) {
    if (!imageUrl || !URL.canParse(imageUrl)) return null;
    const source = new URL(imageUrl);
    const base = new URL(bucket.getPublicUrl("").data.publicUrl);
    if (source.origin !== base.origin || !source.pathname.startsWith(base.pathname)) return null;
    try {
        const path = decodeURIComponent(source.pathname.slice(base.pathname.length));
        if (path.split("/").some(part => !part || part === "." || part === "..")) return null;
        return path;
    } catch {
        return null;
    }
}

export async function removeUnusedPlacePhoto(client, imageUrl) {
    if (!imageUrl) return;
    const bucket = client.storage.from(bucketName);
    const path = getPhotoPath(imageUrl, bucket);
    if (!path) return;

    const urls = [...new Set([imageUrl, bucket.getPublicUrl(path).data.publicUrl])];
    try {
        // const references = await Promise.all(["attractions", "restaurants"].map(table =>
        //     client.from(table).select("id").in("image_url", urls).limit(1)
        // ));
        const references = await Promise.all(
            ["attractions", "restaurants"].flatMap(table => [
                client.from(table).select("id").in("image_url", urls).limit(1),

                client.from(table).select("id").overlaps("image_urls", urls).limit(1),
            ])
        );

        for (const reference of references) {
            if (reference.error) throw reference.error;
            if (reference.data.length) return;
        }

        for (let attempt = 0; attempt < 2; attempt++) {
            const { data, error } = await bucket.remove([path]);
            if (!error && data?.length) return;
            if (attempt === 1) throw error ?? new Error("Storage에서 삭제한 파일을 반환하지 않았어요.");
        }
    } catch (error) {
        console.error("장소 사진 정리 실패:", path, error.message);
        return `기존 사진 정리를 확인하지 못했어요. Supabase Storage의 ${bucketName}/${path} 파일을 확인해 주세요.`;
    }
}

// export async function finishPlaceDeletion(place, token) {
//     const warning = await removeUnusedPlacePhoto(getUserClient(token), place.image_url);
//     return warning ? { id: place.id, warning: `장소는 삭제했어요. ${warning}` } : { id: place.id };
// }
export async function finishPlaceDeletion(place, token) {
    const client = getUserClient(token);

    const photoUrls = new Set(place.image_urls ?? []);
    if (place.image_url) photoUrls.add(place.image_url);

    const warnings = [];
    for (const url of photoUrls) {
        const warning = await removeUnusedPlacePhoto(client, url);
        if (warning) warnings.push(warning);
    }

    if (warnings.length > 0) {
        return { id: place.id, warning: `장소는 삭제했어요. ${warnings.join(" ")}` };
    }
    return { id: place.id };
}