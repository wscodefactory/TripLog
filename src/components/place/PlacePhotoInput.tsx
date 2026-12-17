import { useLayoutEffect, useRef, useState } from "react";
import { placePhotoAccept } from "../../utils/place/uploadPlacePhoto";

type Preview = { url: string; name: string };
type Selection = { id: string; file: File };

function savedFileName(url: string) {
    const lastPart = url.split(/[?#]/, 1)[0].split("/").pop() || "사진";
    try {
        return decodeURIComponent(lastPart);
    } catch {
        return lastPart;
    }
}

function PhotoRow({
    photo,
    isSaving,
    onOpen,
    onRemove,
}: {
    photo: string | File;
    isSaving: boolean;
    onOpen: (preview: Preview) => void;
    onRemove: () => void;
}) {
    const thumbnail = useRef<HTMLImageElement>(null);

    useLayoutEffect(() => {
        const image = thumbnail.current;
        if (typeof photo === "string" || !image) return;

        const url = URL.createObjectURL(photo);
        image.src = url;
        return () => URL.revokeObjectURL(url);
    }, [photo]);

    const saved = typeof photo === "string";
    const name = saved ? savedFileName(photo) : photo.name;
    const prompt = saved
        ? `‘${name}’ 사진을 삭제할까요? 장소 수정을 저장하면 반영돼요.`
        : `‘${name}’ 사진을 업로드 목록에서 뺄까요?`;

    return (
        <li className="place-photo-row">
            <button
                type="button"
                className="place-photo-open"
                aria-label={`${name} 크게 보기`}
                disabled={isSaving || (saved && !photo)}
                onClick={() => {
                    const url = saved ? photo : thumbnail.current?.src;
                    if (url) onOpen({ url, name });
                }}
            >
                {(!saved || photo) && (
                    <img ref={thumbnail} src={saved ? photo : undefined} alt="" width="48" height="48" />
                )}
                <span>{name}</span>
            </button>
            <button
                type="button"
                className="place-photo-remove"
                aria-label={`${name} 삭제`}
                disabled={isSaving}
                onClick={() => {
                    if (window.confirm(prompt)) onRemove();
                }}
            >
                ×
            </button>
        </li>
    );
}

export default function PlacePhotoInput({ photos, isSaving }: { photos: string[]; isSaving: boolean }) {
    const [selected, setSelected] = useState<Selection[]>([]);
    const [removedUrls, setRemovedUrls] = useState<string[]>([]);
    const [preview, setPreview] = useState<Preview | null>(null);
    const input = useRef<HTMLInputElement>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    const remaining = photos.filter(url => !removedUrls.includes(url));

    function openPreview(next: Preview) {
        setPreview(next);
        dialog.current?.showModal();
    }

    function removeSelected(id: string) {
        const remainingFiles = selected.filter(item => item.id !== id);
        const transfer = new DataTransfer();
        for (const item of remainingFiles) transfer.items.add(item.file);
        if (input.current) input.current.files = transfer.files;
        setSelected(remainingFiles);
    }

    return (
        <>
            <p>
                <label>
                    장소 사진 (JPG 또는 PNG)
                    <input
                        ref={input}
                        type="file"
                        name="photo"
                        accept={placePhotoAccept}
                        multiple
                        disabled={isSaving}
                        onChange={event =>
                            setSelected(
                                Array.from(event.target.files ?? [], file => ({
                                    id: crypto.randomUUID(),
                                    file,
                                })),
                            )
                        }
                    />
                </label>
            </p>
            {remaining.length > 0 && (
                <div className="place-photo-files">
                    <p>저장된 사진 ({remaining.length}장)</p>
                    <ul>
                        {remaining.map(url => (
                            <PhotoRow
                                key={url}
                                photo={url}
                                isSaving={isSaving}
                                onOpen={openPreview}
                                onRemove={() => setRemovedUrls(current => [...current, url])}
                            />
                        ))}
                    </ul>
                </div>
            )}
            {removedUrls.map(url => (
                <input key={url} type="hidden" name="remove_photo_url" value={url} />
            ))}
            {removedUrls.length > 0 && (
                <p role="status">수정을 저장하면 사진 {removedUrls.length}장이 삭제돼요.</p>
            )}
            {selected.length > 0 && (
                <div className="place-photo-files">
                    <p>새로 선택한 사진 ({selected.length}장)</p>
                    <ul>
                        {selected.map(({ id, file }) => (
                            <PhotoRow
                                key={id}
                                photo={file}
                                isSaving={isSaving}
                                onOpen={openPreview}
                                onRemove={() => removeSelected(id)}
                            />
                        ))}
                    </ul>
                </div>
            )}
            <dialog
                ref={dialog}
                className="place-photo-dialog"
                aria-label="사진 미리보기"
                onClose={() => setPreview(null)}
                onClick={event => {
                    if (event.target === dialog.current) dialog.current?.close();
                }}
            >
                {preview && (
                    <div>
                        <header>
                            <span>{preview.name}</span>
                            <button type="button" onClick={() => dialog.current?.close()}>
                                닫기
                            </button>
                        </header>
                        <img src={preview.url} alt={preview.name} />
                    </div>
                )}
            </dialog>
        </>
    );
}
