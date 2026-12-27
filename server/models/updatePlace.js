import { removeUnusedPlacePhoto } from "../services/deletePlacePhoto.js";

export function archivePlace(client,table,id) {
    return client.from(table).update({deleted_at:new Date().toISOString()})
        .eq("id",id).is("deleted_at",null).select("id").maybeSingle();
}

export async function updatePlace(client, table, columns, id, changes, previousUrl, previousUrls) {
    let query = client.from(table).update(changes).eq("id", id).is("deleted_at",null);

    const changesPhoto = changes.image_url !== undefined;

    if (changesPhoto) {
        if (previousUrl === undefined) {
            const current = await client.from(table).select("image_url").eq("id", id).maybeSingle();
            if (current.error || !current.data) return current;
            previousUrl = current.data.image_url;
        }

        query = previousUrl === null ? query.is("image_url", null) : query.eq("image_url", previousUrl);

        if (previousUrls !== undefined) {
            const quotedUrls = previousUrls.map(url => {
                const escaped = url.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
                return `"${escaped}"`;
            });

            const arrayValue = `{${quotedUrls.join(",")}}`;
            query = query.eq("image_urls", arrayValue);
        }
    }

    const result = await query.select(columns).maybeSingle();

    if (result.error || !changesPhoto) return result;

    if (!result.data) {
        return { ...result, status: 409, error: { code: "PHOTO_CONFLICT", message: "장소가 변경됐어요. 새로고침 후 다시 수정해 주세요." } };
    }

    // if (previousUrl !== result.data.image_url) {
    //     const warning = await removeUnusedPlacePhoto(client, previousUrl);
    //     if (warning) result.data.warning = `새 장소 정보를 저장했어요. ${warning}`;
    // }

    const oldPhotos = new Set(previousUrls ?? []);
    if (previousUrl) oldPhotos.add(previousUrl);

    const savedPhotos = new Set(result.data.image_urls ?? []);
    if (result.data.image_url) savedPhotos.add(result.data.image_url);

    const warnings = [];
    for (const url of oldPhotos) {
        if (savedPhotos.has(url)) continue;

        const warnig = await removeUnusedPlacePhoto(client, url);
        if (warnig) warnings.push(warnig);
    }

    if (warnings.length > 0) {
        result.data.warning = `새 장소 정보를 저장했어요. ${warnings.join(" ")}`;
    }

    return result;
}
