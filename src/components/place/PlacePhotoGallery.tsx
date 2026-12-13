import { useEffect, useState } from "react";
import { placePhoto } from "../../utils/place/placePhoto";
import { Icon } from "../ui/Icons";
import { useLanguage } from "../../i18n/useLanguage";
import "../../style/place/PlacePhotoGallery.css";

const slideDurationMs = 5000;

type PlacePhotoGalleryProps = {
    name: string;
    urls: string[];
};

export default function PlacePhotoGallery({ name, urls }: PlacePhotoGalleryProps) {
    const { t } = useLanguage();
    const [index, setIndex] = useState(0);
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
    const image = <img className="review-cover" src={photo} alt={`${name} (${current + 1}/${count})`}
        onError={() => setFailedUrls(previous => [...previous, photo])} />;
    if (count === 1) return image;

    const playbackLabel = t(playing ? "pauseSlideshow" : "playSlideshow");
    return (
        <div className="place-photo-gallery" role="group" aria-label={name}>
            {image}
            <div className="gallery-playback">
                <button type="button" aria-label={playbackLabel} title={playbackLabel}
                    onClick={() => setPlaying(value => !value)}>
                    <Icon name={playing ? "pause" : "play"} size={16} />
                </button>
                <span aria-live={playing ? "off" : "polite"}>{current + 1} / {count}</span>
            </div>
            <button type="button" className="gallery-arrow previous" aria-label={t("previousPhoto")}
                onClick={() => setIndex((current - 1 + count) % count)}>
                <Icon name="chevron" />
            </button>
            <button type="button" className="gallery-arrow next" aria-label={t("nextPhoto")}
                onClick={() => setIndex((current + 1) % count)}>
                <Icon name="chevron" />
            </button>
        </div>
    );
}
