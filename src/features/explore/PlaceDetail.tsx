import { useLanguage } from "../../i18n/useLanguage";
import { useId, useRef, useState, type ReactNode } from "react";
import { filterOptionLabel } from "../../i18n/filterOptionLabels";
// import { placePhoto } from "../../utils/place/placePhoto";
import PlacePhotoGallery from "../../components/place/PlacePhotoGallery";
import Report from "./Report";
import Weather from "./Weather";
import NearFood from "./NearFood";
import PlaceMap from "../../components/place/PlaceMap";
import { Icon } from "../../components/ui/Icons";
import { catalogLink, placeKey, type Place } from "./catalog";
import { coverPhoto } from "../../utils/place/placePhoto";
import RestaurantMenu from "../restaurants/menu/RestaurantMenu";
import RestaurantBusinessHours from "../restaurants/hours/RestaurantBusinessHours";
import { useAdminSession } from "../auth/useAdminSession";
import type { Review } from "../reviews/Review";
import ReviewSection from "../reviews/ReviewSection";
import ReviewForm from "../reviews/ReviewForm";
import { usePlaceReviews } from "../reviews/usePlaceReviews";
import "../../style/reviews/reviews.css";
import "../../style/restaurants/restaurant-detail.css";
import "../../style/place/destination.css";

const tabs = {
    intro: "introTab",
    menu: "menuTab",
    reviews: "reviewsTab",
    location: "locationTab",
} as const;
type Tab = keyof typeof tabs;
const tabIcons = { intro: "compass", menu: "food", reviews: "star", location: "pin" } as const;
type Props = {
    place: Place;
    sourceAddress?: string | null;
    favorite?: ReactNode;
    embedded?: boolean;
    initialTab?: Tab;
    listLink?: string;
    related?: Place[];
    menuRevision?: number;
};

export default function PlaceDetail({
    place,
    sourceAddress = place.address,
    favorite,
    embedded = false,
    initialTab = "intro",
    listLink,
    related = [],
    menuRevision,
}: Props) {
    const { language, t } = useLanguage();
    const { token } = useAdminSession();
    const restaurant = place.kind === "restaurants";
    const label = t(place.kind);
    const category = place.category && filterOptionLabel(place.category, language);
    const reviewsUrl = `/api/${restaurant ? "restaurants" : "places"}/${place.id}/reviews`;
    const data = usePlaceReviews(reviewsUrl, token);
    const [tab, setTab] = useState<Tab>(initialTab);
    const [editor, setEditor] = useState<Review | "new" | null>(null);
    const [notice, setNotice] = useState<"reviewCreated" | "reviewUpdated" | "reviewDeleted" | "">("");
    // const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
    const container = useRef<HTMLDivElement>(null);
    const tabGroup = useRef<HTMLElement>(null);
    const groupId = useId();
    // const photo = placePhoto(place.image_url);
    const photoUrls = place.image_urls?.length
        ? place.image_urls
        : place.image_url
          ? [place.image_url]
          : [];

    function openEditor(review: Review | "new") {
        setNotice("");
        setEditor(review);
        requestAnimationFrame(() => {
            container.current?.querySelector<HTMLButtonElement>(".review-back")?.focus();
        });
    }
    function returnToReviews() {
        setEditor(null);
        setTab("reviews");
        requestAnimationFrame(() =>
            tabGroup.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus(),
        );
    }
    function showTab(nextTab: Tab) {
        setTab(nextTab);
        requestAnimationFrame(() => tabGroup.current?.scrollIntoView({ block: "start" }));
    }

    return (
        <div
            ref={container}
            className={restaurant ? "attraction-detail restaurant-detail" : "attraction-detail"}
            data-standalone={!embedded}
        >
            {editor ? (
                <ReviewForm
                    place={place}
                    reviewsUrl={reviewsUrl}
                    token={token}
                    initialReview={editor === "new" ? undefined : editor}
                    onCancel={returnToReviews}
                    onSaved={(review) => {
                        data.save(review);
                        setNotice(editor === "new" ? "reviewCreated" : "reviewUpdated");
                        returnToReviews();
                    }}
                />
            ) : (
                <>
                    {!embedded && (
                        <>
                            <nav className="detail-breadcrumb" aria-label={t("breadcrumb")}>
                                <a href={listLink ?? catalogLink(place.kind)}>
                                    ← {t(listLink ? "backToList" : restaurant ? "restaurantListLink" : "attractionListLink")}
                                </a>
                                {restaurant && (
                                    <>
                                        <span>/</span>
                                        {place.region && (
                                            <>
                                                {filterOptionLabel(place.region, language)}
                                                <span>/</span>
                                            </>
                                        )}
                                        <strong>{place.name}</strong>
                                    </>
                                )}
                            </nav>
                        </>
                    )}
                    <div className={embedded ? undefined : "destination-hero"}>
                        {!embedded && (
                            <div className="detail-title">
                                <div>
                                    <small className="kicker">
                                        <Icon name={restaurant ? "food" : "pin"} size={15} />
                                        {[label, category].filter(Boolean).join(" · ")}
                                    </small>
                                    <h1>{place.name}</h1>
                                    {place.address && <p><Icon name="pin" size={16} /> {place.address}</p>}
                                    {data.reviews && (
                                        <button
                                            className="detail-rating-link"
                                            onClick={() => showTab("reviews")}
                                        >
                                            <Icon name="star" size={15} />
                                            {data.reviews.length > 0 && (
                                                <strong>
                                                    {(
                                                        data.reviews.reduce(
                                                            (sum, row) => sum + row.rating,
                                                            0,
                                                        ) / data.reviews.length
                                                    ).toFixed(1)}
                                                </strong>
                                            )}
                                            {t(data.reviews.length === 1 ? "oneReview" : "manyReviews", {
                                                count: data.reviews.length,
                                            })}
                                        </button>
                                    )}
                                </div>
                                <div className="destination-save">{favorite}</div>
                            </div>
                        )}

                    {/* {photo && photo !== failedPhoto && (
                <div className={restaurant ? "restaurant-gallery" : undefined}>
                <img
                    className="review-cover"
                    src={photo}
                    alt={t("coverPhoto", { name: place.name })}
                    onError={() => setFailedPhoto(photo)}
                />
                {restaurant && (
                    <img src={photo} alt="" className="gallery-crop" />
                )}
                </div>
            )} */}
                        <PlacePhotoGallery
                            key={`${place.kind}-${place.id}`}
                            name={place.name}
                            urls={photoUrls}
                            expandable={!embedded}
                        />
                    </div>

                    <div className="detail-columns">
                        <div className="detail-main">
                            <nav
                                ref={tabGroup}
                                className="detail-tabs"
                                aria-label={t("detailNavigation")}
                            >
                                {(Object.keys(tabs) as Tab[])
                                    .filter((key) => restaurant || key !== "menu")
                                    .map((key) => (
                                        <button
                                            key={key}
                                            type="button"
                                            aria-pressed={tab === key}
                                            aria-controls={groupId}
                                            onClick={() => setTab(key)}
                                        >
                                            {!embedded && <Icon name={tabIcons[key]} size={17} />}
                                            {t(tabs[key])}{" "}
                                            {key === "reviews" && data.reviews && (
                                                <span>{data.reviews.length}</span>
                                            )}
                                        </button>
                                    ))}
                            </nav>
                            <div id={groupId} key={tab} className="detail-tab-content">
                                {tab === "intro" && (
                                    <div className="detail-intro">
                                        <small className="kicker">{t("introKicker")}</small>
                                        <h2>{t(restaurant ? "restaurantIntro" : "placeIntro")}</h2>
                                        <p>{place.description || t("missingIntro")}</p>
                                        {restaurant && category && (
                                            <span className="food-tag"># {category}</span>
                                        )}
                                        {!embedded && <Report place={place} signedIn={!!token} />}
                                        {!embedded && <Weather place={{...place, address: sourceAddress ?? place.address}} />}
                                        {!restaurant && !embedded && <NearFood place={{...place, address: sourceAddress ?? place.address}} />}
                                        {place.region && related.length > 0 && (
                                            <section className="related-places">
                                                <h3>{t(restaurant ? "otherFood" : "otherSights", {
                                                    region: filterOptionLabel(place.region, language),
                                                })}</h3>
                                                <div>
                                                    {related.map(item => {
                                                        const photo = coverPhoto(item);
                                                        const from = listLink ? "?from=" + encodeURIComponent(listLink) : "";
                                                        return (
                                                            <a key={item.id} href={"#detail/" + placeKey(item) + from}>
                                                                {photo && <img loading="lazy" src={photo} alt=""
                                                                    onError={event => { event.currentTarget.hidden = true; }} />}
                                                                <strong>{item.name}</strong>
                                                            </a>
                                                        );
                                                    })}
                                                </div>
                                            </section>
                                        )}
                                        {restaurant && embedded && place.region && (
                                            <span className="food-tag">
                                                # {filterOptionLabel(place.region, language)}
                                            </span>
                                        )}
                                    </div>
                                )}
                                {restaurant && tab === "menu" && (
                                    <section className="restaurant-menu">
                                        <RestaurantMenu
                                            restaurantId={place.id}
                                            localize={!embedded}
                                            revision={menuRevision}
                                            showCreateForm={!embedded}
                                        />
                                    </section>
                                )}
                                {tab === "location" && (
                                    <>
                                        <h2>{t("locationTab")}</h2>
                                        <p>{place.address}</p>
                                        <PlaceMap
                                            key={JSON.stringify([place.kind, place.id, sourceAddress, place.latitude, place.longitude])}
                                            place={{ ...place, address: sourceAddress }}
                                        />
                                    </>
                                )}
                                {tab === "reviews" && (
                                    <>
                                        {notice && <p role="status">{t(notice)}</p>}
                                        <ReviewSection
                                            reviews={data.reviews}
                                            error={data.error}
                                            token={token}
                                            onRetry={data.retry}
                                            onWrite={() => openEditor("new")}
                                            onEdit={openEditor}
                                            onDeleted={(id) => {
                                                data.remove(id);
                                                setNotice("reviewDeleted");
                                            }}
                                        />
                                    </>
                                )}
                            </div>
                        </div>
                        <aside className="visit-info">
                            <h3>{t("visitInfo")}</h3>
                            <dl>
                                <div>
                                    <Icon name="pin" size={16} />
                                    <dt>{t("address")}</dt>
                                    <dd>{place.address || t("missingAddress")}</dd>
                                </div>
                                {place.phone && (
                                    <div>
                                        <Icon name="help" size={16} />
                                        <dt>{t("phone")}</dt>
                                        <dd>{place.phone}</dd>
                                    </div>
                                )}
                                {!restaurant && (
                                    <>
                                        <div>
                                            <Icon name="clock" size={16} />
                                            <dt>{t("attractionHours")}</dt>
                                            <dd className="visit-schedule">
                                                {place.opening_hours || t("scheduleUnlisted")}
                                            </dd>
                                        </div>
                                        <div>
                                            <Icon name="sun" size={16} />
                                            <dt>{t("attractionClosedDays")}</dt>
                                            <dd className="visit-schedule">
                                                {place.closed_days || t("scheduleUnlisted")}
                                            </dd>
                                        </div>
                                    </>
                                )}
                            </dl>
                            {restaurant && (
                                <RestaurantBusinessHours hours={place.business_hours ?? null} />
                            )}
                            <button
                                type="button"
                                className="primary"
                                onClick={() => showTab("location")}
                            >
                                <Icon name="route" size={16} />
                                {t("locationTab")}
                            </button>
                            <button type="button" onClick={() => openEditor("new")}>
                                <Icon name="edit" size={16} />
                                {t("leaveReview")}
                            </button>
                        </aside>
                    </div>
                </>
            )}
        </div>
    );
}
