import { useState, type ReactNode } from "react";
import { Icon } from "../../components/ui/Icons";
import { placeKey, type CatalogPlace } from "./catalog";
import { useLanguage } from "../../i18n/useLanguage";
import { filterOptionLabel } from "../../i18n/filterOptionLabels";
import { coverPhoto } from "../../utils/place/placePhoto";

export default function PlaceCard({
    place,
    favorite,
    meters,
    listLink,
}: {
    place: CatalogPlace;
    favorite: ReactNode;
    meters?: number;
    listLink?: string;
}) {
    const { language, t } = useLanguage();
    const [failed, setFailed] = useState(false);
    const photo = coverPhoto(place);
    return (
        <article className="place-card">
            <a
                href={"#detail/" + placeKey(place) + (listLink ? "?from=" + encodeURIComponent(listLink) : "")}
                aria-label={t("placeDetailsLabel", { place: place.name })}
            >
                <div className={"place-photo " + place.kind}>
                    {photo && !failed ? (
                        <img src={photo} alt="" loading="lazy" onError={() => setFailed(true)} />
                    ) : (
                        <Icon name={place.kind === "attractions" ? "pin" : "food"} size={32} />
                    )}
                    <span className="type-badge">
                        <Icon name={place.kind === "restaurants" ? "food" : "pin"} size={12} />
                        {t(place.kind)}
                    </span>
                </div>
                <div className="place-copy">
                    {place.region && (
                        <small>
                            <Icon name="pin" size={12} />
                            {filterOptionLabel(place.region, language)}
                        </small>
                    )}
                    <h3>{place.name}</h3>
                    {meters !== undefined && <b>{Math.round(meters)} m</b>}
                    <small>
                        {place.average_rating !== null && (
                            <>
                                <Icon name="star" size={14} />
                                <strong>{place.average_rating.toFixed(1)}</strong>
                                <span aria-hidden="true">·</span>
                            </>
                        )}
                        {t(place.review_count === 1 ? "oneReview" : "manyReviews", {
                            count: place.review_count,
                        })}
                    </small>
                    <p>{place.description || place.address}</p>
                    {place.category && <span>{filterOptionLabel(place.category, language)}</span>}
                </div>
            </a>
            <div className="card-save">{favorite}</div>
        </article>
    );
}
