import { useLanguage } from "../../i18n/LanguageProvider";

function GuideParagraph({ text, href, label }: { text: string; href: string; label: string }) {
    const [before, after] = text.split("{link}");
    return <p>{before}<a href={href}>{label}</a>{after}</p>;
}

export default function TravelGuide() {
    const { t } = useLanguage();

    return <>
        <div className="page-heading">
            <small className="kicker">{t("guideKicker")}</small>
            <h1>{t("guideTitle")}</h1>
        </div>
        <div className="panel">
            <h2>{t("guidePlacesHeading")}</h2>
            <p>{t("guidePlacesText")}</p>
            <h2>{t("guideDirectionsHeading")}</h2>
            <p>{t("guideDirectionsText", { directions: t("directionsHere") })}</p>
            <h2>{t("guideJournalHeading")}</h2>
            <GuideParagraph
                text={t("guideJournalText", { newEntry: t("journalNew") })}
                href="#journal"
                label={t("myJournal")}
            />
            <h2>{t("guideTranslatorHeading")}</h2>
            <GuideParagraph
                text={t("guideTranslatorText", { translate: t("translatorSubmit"), copy: t("translatorCopy") })}
                href="#translate"
                label={t("travelTranslator")}
            />
            <a className="pill" href="#home">{t("guideExploreLink")}</a>
        </div>
    </>;
}
