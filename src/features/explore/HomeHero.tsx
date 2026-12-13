import { useState, type FormEvent } from "react";
import { useLanguage } from "../../i18n/useLanguage";
import { filterOptionLabel } from "../../i18n/filterOptionLabels";
import { Icon } from "../../components/ui/Icons";
import { catalogLink } from "./catalog";

export function SearchBar({
    kind,
    query,
    region = "",
    category = "",
}: {
    kind: string;
    query: string;
    region?: string;
    category?: string;
}) {
    const { language, t } = useLanguage();
    const [draft, setDraft] = useState<string | null>(null);
    const displayQuery = query === "서울" ? filterOptionLabel(query, language) : query;
    function submitSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const entered = String(fields.get("query")).trim();
        const nextKind = String(fields.get("kind"));

        window.location.hash = catalogLink(
            nextKind,
            entered === displayQuery ? query : entered,
            region,
            nextKind === kind ? category : ""
        );
    }

    return (
        <form className="travel-search" role="search" onSubmit={submitSearch}>
            <span className="search-symbol">
                <Icon name="pin" />
            </span>
            <label>
                <span>{t("destinationSearch")}</span>
                <input
                    name="query"
                    type="search"
                    value={draft ?? displayQuery}
                    onChange={event => setDraft(event.target.value)}
                    placeholder={t("destinationPlaceholder")}
                />
            </label>
            <select aria-label={t("searchCategory")} name="kind" defaultValue={kind}>
                <option value="">{t("allCategories")}</option>
                <option value="attractions">{t("attractions")}</option>
                <option value="restaurants">{t("restaurants")}</option>
            </select>
            <button className="primary">
                <Icon name="search" size={18} />
                {t("searchButton")}
            </button>
        </form>
    );
}

const shortcuts = [
    ["attractions", "attractionsHint", "pin", catalogLink("attractions")],
    ["restaurants", "restaurantsHint", "food", catalogLink("restaurants")],
    ["myJournal", "journalHint", "route", "#journal"],
] as const;

export function HomeHero() {
    const { t } = useLanguage();
    return (
        <>
            <div className="page-heading">
                <h1>
                    {t("homeHeading")}
                    <span>{t("questionMark")}</span>
                </h1>
                <p>{t("homeIntro")}</p>
            </div>
            <section className="hero">
                <div className="hero-copy">
                    <small className="kicker">{t("heroKicker")}</small>
                    <h2>
                        {t("heroTitleFirst")}
                        <br />
                        {t("heroTitleSecond")}
                    </h2>
                    <p>{t("heroDescription")}</p>
                    <a className="pill" href={catalogLink("", "서울")}>
                        {t("exploreSeoul")}
                        <Icon name="arrow" size={15} />
                    </a>
                </div>
                <div className="hero-photo">
                    <img src="/palace-editorial.webp" alt={t("palaceAlt")} fetchPriority="high" />
                    <span>
                        <Icon name="pin" size={14} />
                        {t("palaceCaption")}
                    </span>
                </div>
            </section>
            <SearchBar kind="" query="" />
            <section className="shortcut-section">
                <h2>{t("shortcutHeading")}</h2>
                <div className="shortcuts">
                    {shortcuts.map(([name, sub, icon, href]) => (
                        <a href={href} key={name}>
                            <i>
                                <Icon name={icon} />
                            </i>
                            <div>
                                <strong>{t(name)}</strong>
                                <small>{t(sub)}</small>
                            </div>
                            <Icon name="chevron" size={14} />
                        </a>
                    ))}
                </div>
            </section>
        </>
    );
}
