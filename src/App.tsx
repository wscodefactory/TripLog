import { useLanguage } from "./i18n/useLanguage";
import {
    Activity,
    lazy,
    Suspense,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import {
    WalkingJournalContext,
    type WalkTrackPoint,
} from "./features/routes/walking/WalkingJournalContext";
import TravelShell from "./components/layout/TravelShell";
import TravelGuide from "./features/explore/TravelGuide";
import Discovery from "./features/explore/Discovery";
import Journal from "./features/journal/Journal";
import { catalogLink } from "./features/explore/catalog";
import { auth, loginExpiryKey, useAdminSession } from "./features/auth/useAdminSession";
import { finishGoogleLogin, hasGoogleLoginCallback } from "./features/auth/googleLogin";
import AdminAccount from "./features/auth/AdminAccount";
import { RouteDestinationContext } from "./features/routes/RouteDestinationContext";
import type { RoutePoint } from "./features/routes/RoutePointSearch";
import TravelTranslator from "./features/translate/TravelTranslator";

const RouteSearchForm = lazy(() => import("./features/routes/RouteSearchForm"));
const Management = lazy(() => import("./features/admin/Management"));

export default function App() {
    const { t } = useLanguage();
    const [hash, setHash] = useState(window.location.hash);
    const [returningFromGoogle, setReturningFromGoogle] = useState(hasGoogleLoginCallback);
    const [openedDirections, setOpenedDirections] = useState(
        hash === "#directions",
    );
    const [destination, setDestination] = useState<RoutePoint | null>(null);
    const [revision, setRevision] = useState(0);
    const heading = useRef<HTMLHeadingElement>(null);
    const { token, isAdmin, userId, sessionReady, requiresNickname } = useAdminSession();

    const [pendingWalk, setPendingWalk] = useState<{
        ownerId: string | null;
        track: WalkTrackPoint[];
    } | null>(null);

    const openWalkingJournal = useCallback(
        (track: WalkTrackPoint[]) => {
        if (track.length === 0) return;

        setPendingWalk({ ownerId: userId, track });
        window.location.hash = "journal?from=walk";
        },
        [userId],
    );

    useEffect(() => {
        if (!sessionReady || !userId) return;

        const expireAt = Number(sessionStorage.getItem(loginExpiryKey));
        let timer: number;
        let signingOut = false;
        let active = true;

        async function checkExpiry() {
        window.clearTimeout(timer);
        if (!active || signingOut) return;

        const remaining = expireAt - Date.now();

        if (remaining > 0) {
            timer = window.setTimeout(checkExpiry, remaining);
            return;
        }

        signingOut = true;
        const { error } = await auth.auth.signOut({ scope: "local" });

        if (error && active) {
            signingOut = false;
            timer = window.setTimeout(checkExpiry, 5000);
        }
        }

        void checkExpiry();
        window.addEventListener("focus", checkExpiry);

        return () => {
        active = false;
        window.clearTimeout(timer);
        window.removeEventListener("focus", checkExpiry);
        };
    }, [sessionReady, userId]);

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

    useEffect(() => {
        if (!returningFromGoogle) return;

        let active = true;
        void finishGoogleLogin().then((result) => {
            if (!active) return;

            const nextHash = result === "failed"
                ? "#account?google=failed"
                : result === "chooseNickname" ? "#account" : "#home";

            window.history.replaceState(window.history.state, "", window.location.pathname + nextHash);
            setHash(nextHash);
            setReturningFromGoogle(false);
        });

        return () => { active = false; };
    }, [returningFromGoogle]);

    useEffect(() => {
        if (requiresNickname && !returningFromGoogle && hash !== "#account") {
            window.location.replace("#account");
        }
    }, [hash, requiresNickname, returningFromGoogle]);

    const [path, search] = hash.slice(1).split("?");
    const [page, ...detail] = (path || "home").split("/");
    const params = new URLSearchParams(search);
    const kind = params.get("kind");
    let active = "#" + page;
    if (page === "places") active = kind ? catalogLink(kind) : "#home";
    if (page === "detail") active = catalogLink(detail[0]);

    function chooseDestination(place: RoutePoint) {
        setDestination(place);
        setRevision((value) => value + 1);
        window.location.hash = "directions";
    }

    function renderPage() {
        switch (page) {
        case "directions":
            return null;
        case "account":
            return <AdminAccount googleResult={params.get("google")} />;
        case "manage":
            if (!sessionReady) return <p role="status">{t("journalCheckingSession")}</p>;
            if (!isAdmin) {
                return (
                    <div className="empty">
                        <p role="alert">{t("adminAccessDenied")}</p>
                        {!token && <a className="pill" href="#account">{t("signInOrSignUp")}</a>}
                    </div>
                );
            }
            return <Management />;
        case "journal":
            return sessionReady ? (
            <Journal
                key={userId ?? "device"}
                token={token}
                incomingTrack={
                params.get("from") === "walk" && pendingWalk?.ownerId === userId
                    ? pendingWalk.track
                    : undefined
                }
                onTrackSaved={savedTrack => {
                    setPendingWalk(current => 
                        current?.track === savedTrack ? null : current
                    );
                }}
            />
            ) : (
            <p role="status">{t("journalCheckingSession")}</p>
            );
        case "translate":
            return <TravelTranslator />;
        case "help":
            return <TravelGuide />;
        default:
            return (
            <Discovery
                key={hash}
                page={["places", "detail", "saved"].includes(page) ? page : "home"}
                params={params}
                detailKey={detail.join("/")}
                token={token}
            />
            );
        }
    }

    if (!sessionReady || returningFromGoogle) {
        return (
            <main className="account-setup">
                <p role="status">{t(returningFromGoogle ? "signingIn" : "journalCheckingSession")}</p>
            </main>
        );
    }

    if (requiresNickname) {
        return (
            <main className="account-setup">
                <AdminAccount key={userId} nicknameSetup />
            </main>
        );
    }

    return (
        <TravelShell active={active} loggedIn={Boolean(token)}>
        <WalkingJournalContext.Provider value={openWalkingJournal}>
            <RouteDestinationContext.Provider value={chooseDestination}>
            <Suspense fallback={<p role="status">{t("pageLoading")}</p>}>
                {openedDirections && (
                <Activity
                    key={"directions-" + (userId ?? "device")}
                    mode={page === "directions" ? "visible" : "hidden"}
                >
                    <div className="page-heading">
                    <small className="kicker">{t("routeKicker")}</small>
                    <h1>{t("routeHeading")}</h1>
                    <p>{t("routeIntro")}</p>
                    </div>
                    <div className="panel route-panel">
                    <RouteSearchForm
                        headingRef={heading}
                        end={destination}
                        onEndChange={setDestination}
                        destinationRevision={revision}
                    />
                    </div>
                </Activity>
                )}
                {renderPage()}
            </Suspense>
            </RouteDestinationContext.Provider>
        </WalkingJournalContext.Provider>
        </TravelShell>
    );
    }
