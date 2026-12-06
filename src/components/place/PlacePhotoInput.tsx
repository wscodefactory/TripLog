import { useState } from "react";
import { placePhotoAccept } from "../../utils/uploadPlacePhoto";

export default function PlacePhotoInput({ hasPhoto, isSaving }: { hasPhoto: boolean; isSaving: boolean }) {
    const [removePhoto, setRemovePhoto] = useState(false);

    return <>
        <p><label>
            장소 사진 (JPG 또는 PNG)
            <input type="file" name="photo" accept={placePhotoAccept} disabled={isSaving || removePhoto} />
        </label></p>
        {hasPhoto && <p><label>
            <input type="checkbox" name="remove_photo" checked={removePhoto}
                disabled={isSaving} onChange={event => setRemovePhoto(event.target.checked)} />
            수정 시 기존 사진 삭제
        </label></p>}
    </>;
}
