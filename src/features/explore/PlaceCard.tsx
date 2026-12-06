import { useState, type ReactNode } from "react";
import { Icon } from "./Icons";
// import { placeKey, type Place } from "./catalog";
import { placeKey, type CatalogPlace } from "./catalog";
import { useLanguage } from "../../i18n/LanguageProvider";
import { filterOptionLabel } from "../../i18n/filterOptionLabels";
import { placePhoto } from "../attractions/placePhoto";


// export default function PlaceCard({ place, favorite }: { place: Place; favorite: ReactNode }) {
export default function PlaceCard({ place, favorite }: { place: CatalogPlace; favorite: ReactNode }) {
    const { language, t } = useLanguage();
    const [failed, setFailed] = useState(false);
    const photo = placePhoto(place.image_url);
    return <article className="place-card">
        <a href={"#detail/" + placeKey(place)} aria-label={t("placeDetailsLabel").replace("{place}", () => place.name)}>
            <div className={"place-photo " + place.kind}>
                {photo && !failed ? <img src={photo} alt="" loading="lazy" onError={() => setFailed(true)}/> : <Icon name={place.kind === "attractions" ? "pin" : "food"} size={32}/>}
                <span className="type-badge"><Icon name={place.kind === "restaurants" ? "food" : "pin"} size={12}/>{t(place.kind)}</span>
            </div>
            <div className="place-copy">{place.region && <small><Icon name="pin" size={12}/>{filterOptionLabel(place.region, language)}</small>}
                <h3>{place.name}</h3>
                <small>
                    {place.average_rating !== null && (
                        <>
                            <Icon name="star" size={14}/>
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
    </article>;
}
