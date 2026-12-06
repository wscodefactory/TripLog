import { removeUnusedPlacePhoto } from "../services/deletePlacePhoto.js";

export async function updatePlace(client, table, columns, id, changes, previousUrl) {
    let query = client.from(table).update(changes).eq("id", id);
    const changesPhoto = changes.image_url !== undefined;
    if (changesPhoto) {
        // 이전 버전의 호출자는 기존 주소를 보내지 않으므로 DB에서 읽어요.
        if (previousUrl === undefined) {
            const current = await client.from(table).select("image_url").eq("id", id).maybeSingle();
            if (current.error || !current.data) return current;
            previousUrl = current.data.image_url;
        }
        // 기존 사진이 달라졌다면 다른 관리 화면의 수정 결과를 덮어쓰지 않아요.
        query = previousUrl === null ? query.is("image_url", null) : query.eq("image_url", previousUrl);
    }
    const result = await query.select(columns).maybeSingle();
    if (result.error || !changesPhoto) return result;
    if (!result.data) {
        return { ...result, status: 409, error: { code: "PHOTO_CONFLICT", message: "장소가 변경됐어요. 새로고침 후 다시 수정해 주세요." } };
    }
    if (previousUrl !== result.data.image_url) {
        const warning = await removeUnusedPlacePhoto(client, previousUrl);
        if (warning) result.data.warning = `새 장소 정보를 저장했어요. ${warning}`;
    }
    return result;
}
