import { useLanguage } from "../../i18n/LanguageProvider";
import { useId, useRef, useState, type ReactNode } from "react";
import { filterOptionLabel } from "../../i18n/filterOptionLabels";
import { placePhoto } from "../attractions/placePhoto";
import PlaceMap from "../../components/place/PlaceMap";
import { Icon } from "../explore/Icons";
import { catalogLink, type Place } from "./catalog";
import RestaurantMenu from "../restaurants/RestaurantMenu";
import { useAdminSession } from "../auth/useAdminSession";
import type { Review } from "../reviews/Review";
import ReviewSection from "../reviews/ReviewSection";
import ReviewForm from "../reviews/ReviewForm";
import { usePlaceReviews } from "../reviews/usePlaceReviews";
import "../reviews/reviews.css";
import "../restaurants/restaurant-detail.css";

const tabs = { intro: "introTab", menu: "menuTab", reviews: "reviewsTab", location: "locationTab" } as const;
type Tab = keyof typeof tabs;
type Props = { place: Place; sourceAddress?: string | null; favorite?: ReactNode; embedded?: boolean; initialTab?: Tab };

export default function PlaceDetail({ place, sourceAddress = place.address, favorite, embedded = false, initialTab = "intro" }: Props) {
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
    const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
    const container = useRef<HTMLDivElement>(null);
    const tabGroup = useRef<HTMLElement>(null);
    const groupId = useId();
    const photo = placePhoto(place.image_url);

    function openEditor(review: Review | "new") {
        setNotice("");
        setEditor(review);
        requestAnimationFrame(() => { container.current?.querySelector<HTMLButtonElement>(".review-back")?.focus(); });
    }
    function returnToReviews() {
        setEditor(null);
        setTab("reviews");
        requestAnimationFrame(() => tabGroup.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus());
    }
    function showLocation() {
        setTab("location");
        requestAnimationFrame(() => tabGroup.current?.scrollIntoView({ block: "start" }));
    }

    return <div ref={container} className={restaurant ? "attraction-detail restaurant-detail" : "attraction-detail"}>
        {editor ? <ReviewForm place={place} reviewsUrl={reviewsUrl} token={token} initialReview={editor === "new" ? undefined : editor}
            onCancel={returnToReviews} onSaved={review => {
                data.save(review);
                setNotice(editor === "new" ? "reviewCreated" : "reviewUpdated");
                returnToReviews();
            }}/> : <>
            {!embedded && <>
                <nav className="detail-breadcrumb" aria-label={t("breadcrumb")}><a href={catalogLink(place.kind)}>← {t(restaurant ? "restaurantListLink" : "attractionListLink")}</a>{restaurant && <><span>/</span>{place.region && <>{filterOptionLabel(place.region, language)}<span>/</span></>}<strong>{place.name}</strong></>}</nav>
                <div className="detail-title page-heading">
                    <div><small className="kicker">{[label, category].filter(Boolean).join(" · ")}</small>
                        <h1>{place.name}</h1><p>{place.address}</p>
                        {restaurant && data.reviews && <button className="detail-rating-link" onClick={() => {
                            setTab("reviews");
                            requestAnimationFrame(() => tabGroup.current?.scrollIntoView({block: "start"}));
                        }}><Icon name="star" size={15}/>{data.reviews.length > 0 && <strong>{(data.reviews.reduce((sum, row) => sum + row.rating, 0) / data.reviews.length).toFixed(1)}</strong>}{t(data.reviews.length === 1 ? "oneReview" : "manyReviews", { count: data.reviews.length })}</button>}</div>{favorite}
                </div>
            </>}
            {photo && photo !== failedPhoto && <div className={restaurant ? "restaurant-gallery" : undefined}>
                <img className="review-cover" src={photo} alt={t("coverPhoto", { name: place.name })} onError={() => setFailedPhoto(photo)}/>
                {restaurant && <img src={photo} alt="" className="gallery-crop"/>}
            </div>}
            <div className="detail-columns">
                <div className="detail-main">
                    <nav ref={tabGroup} className="detail-tabs" aria-label={t("detailNavigation")}>
                        {(Object.keys(tabs) as Tab[]).filter(key => restaurant || key !== "menu").map(key => <button key={key} type="button" aria-pressed={tab === key} aria-controls={groupId}
                            onClick={() => setTab(key)}>{t(tabs[key])} {key === "reviews" && data.reviews && <span>{data.reviews.length}</span>}</button>)}
                    </nav>
                    <div id={groupId} className="detail-tab-content">
                        {tab === "intro" && <div className="detail-intro"><small className="kicker">{t("introKicker")}</small><h2>{t(restaurant ? "restaurantIntro" : "placeIntro")}</h2><p>{place.description || t("missingIntro")}</p>
                            {restaurant && category && <span className="food-tag"># {category}</span>}
                        </div>}
                        {restaurant && tab === "menu" && <section className="restaurant-menu"><h2>{t("menuTab")}</h2><RestaurantMenu restaurantId={place.id} localize={!embedded}/></section>}
                        {tab === "location" && <><h2>{t("locationTab")}</h2><p>{place.address}</p><PlaceMap place={{ ...place, address: sourceAddress }}/></>}
                        {tab === "reviews" && <>
                            {notice && <p role="status">{t(notice)}</p>}
                            <ReviewSection reviews={data.reviews} error={data.error} token={token} onRetry={data.retry} onWrite={() => openEditor("new")} onEdit={openEditor}
                                onDeleted={id => { data.remove(id); setNotice("reviewDeleted"); }}/>
                        </>}
                    </div>
                </div>
                <aside className="visit-info">
                    <h3>{t("visitInfo")}</h3>
                    <dl>
                        <div><Icon name="pin" size={16}/><dt>{t("address")}</dt><dd>{place.address || t("missingAddress")}</dd></div>
                        {place.phone && <div><Icon name="help" size={16}/><dt>{t("phone")}</dt><dd>{place.phone}</dd></div>}
                    </dl>
                    <button type="button" className="primary" onClick={showLocation}><Icon name="route" size={16}/>{t("locationTab")}</button>
                    <button type="button" onClick={() => openEditor("new")}><Icon name="edit" size={16}/>{t("leaveReview")}</button>
                </aside>
            </div>
        </>}
    </div>;
}
