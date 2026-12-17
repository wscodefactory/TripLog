import { useLanguage } from "../../i18n/useLanguage";

function GuideParagraph({ text, href, label }: { text: string; href: string; label: string }) {
    const [before, after] = text.split("{link}");
    return (
        <p>
            {before}
            <a href={href}>{label}</a>
            {after}
        </p>
    );
}

export default function TravelGuide() {
    const { t } = useLanguage();

    return (
        <>
            <div className="page-heading">
                <small className="kicker">{t("guideKicker")}</small>
                <h1>{t("guideTitle")}</h1>
            </div>
            <div className="guide-grid">
                <section className="guide-section">
                    <h2>{t("guidePlacesHeading")}</h2>
                    <p>{t("guidePlacesText")}</p>
                    <a href="#places">{t("catalogTitle")} →</a>
                </section>
                <section className="guide-section">
                    <h2>{t("guideDirectionsHeading")}</h2>
                    <p>{t("guideDirectionsText", { directions: t("directionsHere") })}</p>
                    <a href="#directions">{t("directions")} →</a>
                </section>
                <section className="guide-section">
                    <h2>{t("guideJournalHeading")}</h2>
                    <GuideParagraph
                        text={t("guideJournalText", { newEntry: t("journalNew") })}
                        href="#journal"
                        label={t("myJournal")}
                    />
                </section>
                <section className="guide-section">
                    <h2>{t("guideTranslatorHeading")}</h2>
                    <GuideParagraph
                        text={t("guideTranslatorText", {
                            translate: t("translatorSubmit"),
                            copy: t("translatorCopy"),
                        })}
                        href="#translate"
                        label={t("travelTranslator")}
                    />
                </section>
                <a className="pill" href="#home">
                    {t("guideExploreLink")}
                </a>
            </div>
        </>
    );
}
