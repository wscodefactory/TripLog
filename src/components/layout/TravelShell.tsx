import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchHistory } from "../../features/history/useSearchHistory";
import { HistoryNotice } from "../../features/history/SearchHistoryProvider";
import InstallApp from "./InstallApp";
import { Icon, Logo } from "../ui/Icons";
import { catalogLink } from "../../features/explore/catalog";
import { useLanguage } from "../../i18n/useLanguage";

const discover = [
    // ["explore", "compass", "#home"],
    ["navHome", "compass", "#home"],
    ["attractions", "pin", catalogLink("attractions")],
    ["restaurants", "food", catalogLink("restaurants")],
    ["directions", "route", "#directions"],
] as const;
const personal = [
    ["myJournal", "book", "#journal"],
    ["savedPlaces", "heart", "#saved"],
] as const;
const mobile = [
    discover[0],
    ["navSights", "pin", catalogLink("attractions")],
    ["navFood", "food", catalogLink("restaurants")],
    ["navRoutes", "route", "#directions"],
    ["navSaved", "heart", "#saved"],
    ["navJournal", "book", "#journal"],
] as const;
type MenuItem = (typeof discover)[number] | (typeof personal)[number] | (typeof mobile)[number];

export default function TravelShell({
    children,
    active,
    loggedIn,
    isAdmin,
}: {
    children: ReactNode;
    active: string;
    loggedIn: boolean;
    isAdmin: boolean;
}) {
    const { theme, dispatch, status } = useSearchHistory();
    const dark = theme === "dark";
    useEffect(() => {
        document.documentElement.dataset.theme = dark ? "dark" : "light";
    }, [dark]);
    const { preference, setLanguage, t } = useLanguage();
    const [menu, setMenu] = useState(false);
    const menuButton = useRef<HTMLButtonElement>(null);
    const side = useRef<HTMLElement>(null);
    useEffect(() => {
        if (!menu) return;
        side.current?.querySelector<HTMLElement>("a")?.focus();
        function keydown(event: KeyboardEvent) {
            if (event.key === "Escape") closeMenu();
            if (event.key === "Tab") {
                const links = side.current?.querySelectorAll<HTMLElement>("a,button");
                if (!links?.length) return;
                const first = links[0],
                    last = links[links.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                }
                if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        }
        document.addEventListener("keydown", keydown);
        return () => document.removeEventListener("keydown", keydown);
    }, [menu]);
    function closeMenu() {
        setMenu(false);
        menuButton.current?.focus();
    }

    function item([labelKey, icon, href]: MenuItem) {
        return (
            <a key={href} aria-current={active === href ? "page" : undefined} href={href}>
                <Icon name={icon} />
                {t(labelKey)}
            </a>
        );
    }
    return (
        <div className="shell">
            {menu && <button className="scrim" aria-label={t("closeMenu")} onClick={closeMenu} />}
            <aside
                ref={side}
                id="sidebar"
                className={menu ? "sidebar open" : "sidebar"}
                onClick={() => setMenu(false)}
            >
                <a className="brand" href="#home" aria-label={t("homeLink")}>
                    <Logo />
                </a>
                <span className="tagline">{t("brandTagline")}</span>
                <nav aria-label={t("mainMenu")}>
                    <small>{t("discoverHeading")}</small>
                    {discover.map(item)}
                    <hr />
                    <small>{t("journeyHeading")}</small>
                    {personal.map(item)}
                    <InstallApp />
                    <HistoryNotice />
                    <button className="theme-switch" aria-pressed={dark} disabled={status === "loading"}
                        onClick={() => dispatch({type:"setTheme", theme:dark ? "light" : "dark"})}>
                        <span aria-hidden="true">{dark ? "☀" : "☾"}</span> {t("nightMode")}
                        <b aria-hidden="true">{dark ? "ON" : "OFF"}</b>
                    </button>
                </nav>
                <div className="sidebar-foot">
                    <a className="translate-promo" href="#translate" aria-current={active === "#translate" ? "page" : undefined}>
                        <Icon name="translate" />
                        <strong>{t("translatorTitle")}</strong>
                        <span>{t("translatorDescription")}</span>
                        <b>
                            {t("travelTranslator")}
                            <span aria-hidden="true">　→</span>
                        </b>
                    </a>
                    <a href="#help" aria-current={active === "#help" ? "page" : undefined}>
                        <Icon name="help" size={16} />
                        {t("helpPrompt")}
                    </a>
                    {isAdmin && (
                        <a href="#manage" aria-current={active === "#manage" ? "page" : undefined}>
                            <Icon name="lock" size={16} />
                            {t("adminPage")}
                        </a>
                    )}
                </div>
            </aside>
            <div className={active === "#directions" ? "workspace directions-page" : "workspace"}>
                <header className="topbar">
                    <button
                        ref={menuButton}
                        className="menu-toggle"
                        aria-label={t("openMenu")}
                        aria-controls="sidebar"
                        aria-expanded={menu}
                        onClick={() => setMenu(true)}
                    >
                        <Icon name="menu" />
                    </button>
                    <a className="mobile-brand" href="#home" aria-label={t("homeLink")}>
                        <Logo />
                    </a>
                    <span className="header-motto">
                        {t("headerIntro")}
                        <strong>{t("headerEmphasis")}</strong>
                    </span>
                    <div className="top-actions">
                        <label className="locale">
                            <Icon name="globe" size={15} />
                            <select
                                aria-label={t("language")}
                                disabled={status === "loading"}
                                value={preference}
                                onChange={event => {
                                    const value = event.target.value;
                                    if (value === "auto" || value === "ko" || value === "en" || value === "ja") {
                                        setLanguage(value);
                                    }
                                }}
                            >
                                <option value="auto">{t("deviceLanguage")}</option>
                                <option value="ko" lang="ko">
                                    한국어
                                </option>
                                <option value="en" lang="en">
                                    English
                                </option>
                                <option value="ja" lang="ja">
                                    日本語
                                </option>
                            </select>
                        </label>

                        <a href="#account" className="pill" aria-current={active === "#account" ? "page" : undefined}>
                            {t(loggedIn ? "myAccount" : "signInOrSignUp")}
                            <Icon name="arrow" size={14} />
                        </a>
                    </div>
                </header>
                <main id="content">{children}</main>
                <nav className="mobile-tabs" aria-label={t("mainMenu")}>{mobile.map(item)}</nav>
                <footer>
                    <Logo />
                    <span>{t("footerTagline")}</span>
                </footer>
            </div>
        </div>
    );
}
