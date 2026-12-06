import { useLanguage } from "./i18n/LanguageProvider";
import { Activity, lazy, Suspense, useEffect, useRef, useState } from "react";
import TravelShell from "./features/explore/TravelShell";
import TravelGuide from "./features/explore/TravelGuide";
import Discovery from "./features/explore/Discovery";
import Journal from "./features/explore/Journal";
import { catalogLink } from "./features/explore/catalog";
import { useAdminSession } from "./features/auth/useAdminSession";
import AdminAccount from "./features/auth/AdminAccount";
import { RouteDestinationContext } from "./features/routes/RouteDestinationContext";
import type { RoutePoint } from "./features/routes/RoutePointSearch";
import TravelTranslator from "./features/translate/TravelTranslator";

const RouteSearchForm = lazy(() => import("./features/routes/RouteSearchForm"));
const Management = lazy(() => import("./features/explore/Management"));

export default function App() {
    const { t } = useLanguage();
    const [hash, setHash] = useState(window.location.hash);
    const [openedDirections, setOpenedDirections] = useState(hash === "#directions");
    const [destination, setDestination] = useState<RoutePoint | null>(null);
    const [revision, setRevision] = useState(0);
    const heading = useRef<HTMLHeadingElement>(null);
    const { token, isAdmin, userId, sessionReady } = useAdminSession();

    useEffect(() => {
        function navigate() {
            const next = window.location.hash;
            setHash(next);
            if (next === "#directions") setOpenedDirections(true);
            window.scrollTo(0, 0);
        }
        window.addEventListener("hashchange", navigate);
        return () => window.removeEventListener("hashchange", navigate);
    }, []);

    const [path, search] = hash.slice(1).split("?");
    const [page, ...detail] = (path || "home").split("/");
    const params = new URLSearchParams(search);
    const kind = params.get("kind");
    let active = "#" + page;
    if (page === "places") active = kind ? catalogLink(kind) : "#home";
    if (page === "detail") active = catalogLink(detail[0]);

    function chooseDestination(place: RoutePoint) {
        setDestination(place);
        setRevision(value => value + 1);
        window.location.hash = "directions";
    }

    function renderPage() {
        switch (page) {
            case "directions": return null;
            case "account": return <AdminAccount/>;
            case "manage": return <Management isAdmin={isAdmin}/>;
            case "journal":
                return sessionReady
                    ? <Journal key={userId ?? "device"} token={token}/>
                    : <p role="status">{t("journalCheckingSession")}</p>;
            // case "translate": return <>
            //     <div className="page-heading"><small className="kicker">TRAVEL WITHOUT BARRIERS</small><h1>여행 번역기</h1><p>여행에 필요한 말을 번역해 보세요.</p></div>
            //     <div className="panel"><a className="primary" href="https://translate.google.com/?sl=auto&tl=ko&op=translate" target="_blank" rel="noreferrer">Google 번역 열기<Icon name="external" size={16}/></a></div>
            // </>;
            case "translate": return <TravelTranslator/>;
            case "help": return <TravelGuide/>;
            default: return <Discovery key={hash} page={["places", "detail", "saved"].includes(page) ? page : "home"} params={params} detailKey={detail.join("/")} token={token}/>;
        }
    }

    return <TravelShell active={active} loggedIn={Boolean(token)}>
        <RouteDestinationContext.Provider value={chooseDestination}>
            <Suspense fallback={<p role="status">{t("pageLoading")}</p>}>
                {openedDirections && <Activity mode={page === "directions" ? "visible" : "hidden"}>
                    <div className="page-heading"><small className="kicker">{t("routeKicker")}</small><h1>{t("routeHeading")}</h1><p>{t("routeIntro")}</p></div>
                    <div className="panel route-panel"><RouteSearchForm headingRef={heading} end={destination} onEndChange={setDestination} destinationRevision={revision}/></div>
                </Activity>}
                {renderPage()}
            </Suspense>
        </RouteDestinationContext.Provider>
    </TravelShell>;
}
