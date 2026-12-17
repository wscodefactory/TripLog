import { useEffect, useRef, useState } from "react";
import { placePhoto } from "../../utils/place/placePhoto";
import { Icon } from "../ui/Icons";
import { useLanguage } from "../../i18n/useLanguage";
import "../../style/place/PlacePhotoGallery.css";

const slideDurationMs = 5000;

type PlacePhotoGalleryProps = {
    name: string;
    urls: string[];
    expandable?: boolean;
};

export default function PlacePhotoGallery({ name, urls, expandable }: PlacePhotoGalleryProps) {
    const { t } = useLanguage();
    const dialog = useRef<HTMLDialogElement>(null);
    const [index, setIndex] = useState(0);
    const [expanded, setExpanded] = useState(false);
    const [failedUrls, setFailedUrls] = useState<string[]>([]);
    const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const photos = urls.filter(url => placePhoto(url) && !failedUrls.includes(url));
    const count = photos.length;
    const current = Math.min(index, count - 1);
    const photo = photos[current];

    useEffect(() => {
        if (!playing || count < 2) return;
        const timer = window.setTimeout(() => setIndex((current + 1) % count), slideDurationMs);
        return () => window.clearTimeout(timer);
    }, [playing, count, current, photo]);

    if (!photo) return null;

    function move(step: number) {
        setPlaying(false);
        setIndex((current + step + count) % count);
    }

    const image = (
        <img key={photo} className="review-cover" src={photo} alt={`${name} (${current + 1}/${count})`}
            onError={() => setFailedUrls(previous => [...previous, photo])} />
    );
    if (!expandable && count === 1) return image;

    const playbackLabel = t(playing ? "pauseSlideshow" : "playSlideshow");
    const arrows = count > 1 && (
        <>
            <button type="button" className="gallery-arrow previous" aria-label={t("previousPhoto")}
                onClick={() => move(-1)}>
                <Icon name="chevron" />
            </button>
            <button type="button" className="gallery-arrow next" aria-label={t("nextPhoto")}
                onClick={() => move(1)}>
                <Icon name="chevron" />
            </button>
        </>
    );
    return (
        <div className="place-photo-gallery" role="group" aria-label={name}
            onKeyDown={event => {
                if (count < 2) return;
                if (event.key === "ArrowLeft") move(-1);
                if (event.key === "ArrowRight") move(1);
            }}>
            {image}
            {count > 1 && (
                <div className="gallery-playback">
                    <button type="button" aria-label={playbackLabel} title={playbackLabel}
                        onClick={() => setPlaying(value => !value)}>
                        <Icon name={playing ? "pause" : "play"} size={16} />
                    </button>
                    <span aria-live={playing ? "off" : "polite"}>{current + 1} / {count}</span>
                </div>
            )}
            {arrows}
            {expandable && (
                <>
                    <button className="gallery-expand" type="button" onClick={() => {
                        setPlaying(false);
                        setExpanded(true);
                        dialog.current?.showModal();
                    }}>
                        <Icon name="camera" size={17} />
                        {t("viewPhoto")}
                    </button>
                    <dialog ref={dialog} className="photo-viewer" aria-label={name}
                        onClose={() => setExpanded(false)}
                        onClick={event => {
                            if (event.target === event.currentTarget) dialog.current?.close();
                        }}>
                        <button type="button" aria-label={t("dismissPhoto")} className="viewer-close"
                            onClick={() => dialog.current?.close()}>
                            <Icon name="close" />
                        </button>
                        {expanded && <img src={photo} alt={name} />}
                        {arrows}
                        <p aria-live="polite">{name} · {current + 1} / {count}</p>
                    </dialog>
                </>
            )}
        </div>
    );
}
