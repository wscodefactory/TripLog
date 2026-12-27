import { LanguageProvider } from "./i18n/LanguageProvider";
import { useLanguage } from "./i18n/useLanguage";
import { Activity, lazy, Suspense, useCallback, useEffect, useState } from "react";
import {
    WalkingJournalContext,
    type WalkTrackPoint,
} from "./features/routes/walking/WalkingJournalContext";
import { SearchHistoryProvider } from "./features/history/SearchHistoryProvider";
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

const googleLoginDestinations = {
    failed: "#account?google=failed",
    chooseNickname: "#account",
    signedIn: "#home",
} as const;

export default function App() {
    const session = useAdminSession();
    return <SearchHistoryProvider userId={session.userId} isAdmin={session.isAdmin}>
        <LanguageProvider>
            <AppContent session={session} />
        </LanguageProvider>
    </SearchHistoryProvider>;
}

function AppContent({ session }: { session: ReturnType<typeof useAdminSession> }) {
    const { t } = useLanguage();
    const [hash, setHash] = useState(window.location.hash);
    const [returningFromGoogle, setReturningFromGoogle] = useState(hasGoogleLoginCallback);
    const [openedDirections, setOpenedDirections] = useState(hash === "#directions");
    const [leg, setLeg] = useState<{ start: RoutePoint; id: number } | null>(null);
    const [destination, setDestination] = useState<RoutePoint | null>(null);
    const [revision, setRevision] = useState(0);
    const { token, isAdmin, userId, sessionReady, requiresNickname } = session;

    const [pendingWalk, setPendingWalk] = useState<{
        ownerId: string | null;
        track: WalkTrackPoint[];
    } | null>(null);

    // 길찾기 입력란은 계정별로 다시 마운트되지만 외부에서 지정한 도착지는 App에 있어요.
    // 로그인 주체가 바뀐 렌더에서 이전 좌표와 저장 전 GPS 기록을 함께 버려요.
    const [routeOwner, setRouteOwner] = useState(userId);
    if (sessionReady && routeOwner !== userId) {
        setRouteOwner(userId);
        setDestination(null);
        setLeg(null);
        setRevision(0);
        setPendingWalk(null);
    }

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

            const nextHash = googleLoginDestinations[result];

            window.history.replaceState(window.history.state, "", window.location.pathname + nextHash);
            setHash(nextHash);
            setReturningFromGoogle(false);
        });

        return () => {
            active = false;
        };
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
    if (page === "places") active = catalogLink(kind ?? "");
    if (page === "detail") active = catalogLink(detail[0]);

    function chooseDestination(place: RoutePoint, start?: RoutePoint) {
        if (start) setLeg({ start, id: revision + 1 });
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
                            {!token && (
                                <a className="pill" href="#account">
                                    {t("signInOrSignUp")}
                                </a>
                            )}
                        </div>
                    );
                }
                return <Management />;
            case "journal":
                return sessionReady ? (
                    <Journal
                        owner={userId}
                        initialDraft={params.get("draft")}
                        showImport={params.get("import") === "1"}
                        key={userId ?? "device"}
                        token={token}
                        incomingTrack={
                            params.get("from") === "walk" && pendingWalk?.ownerId === userId
                                ? pendingWalk.track
                                : undefined
                        }
                        onTrackSaved={(savedTrack) => {
                            setPendingWalk((current) =>
                                current?.track === savedTrack ? null : current,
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
                        key={page === "detail" ? hash : page + "/" + (kind ?? "")}
                        page={["places", "detail", "saved"].includes(page) ? page : "home"}
                        params={params}
                        userId={userId}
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
        <TravelShell key={userId ?? "guest"} active={active} loggedIn={Boolean(token)} isAdmin={isAdmin}>
            <WalkingJournalContext.Provider value={openWalkingJournal}>
                <RouteDestinationContext.Provider value={chooseDestination}>
                    <Suspense fallback={<p role="status">{t("pageLoading")}</p>}>
                        {openedDirections && (
                            <Activity
                                key={"directions-" + (userId ?? "device")}
                                mode={page === "directions" ? "visible" : "hidden"}
                            >
                                <div className="page-heading route-heading">
                                    <div>
                                        <small className="kicker">{t("routeKicker")}</small>
                                        <h1>{t("routeHeading")}</h1>
                                    </div>
                                    <p>{t("routeIntro")}</p>
                                    <svg viewBox="0 0 400 112" aria-hidden="true">
                                        <g fill="none" stroke="var(--highlight)" strokeOpacity=".22" strokeWidth="2">
                                            <path d="M95 120 211-8M134 124 254-8M180 130 309-8M320 128 197-7M375 128 253-5M410 72 320-8M223 130 354-9M291 130 405 8M99 15l105 104" />
                                            <path d="M6 115Q97 35 175 78T341 45L390-12" strokeWidth="15" />
                                        </g>
                                        <path className="route-sketch" d="M86 80h57q8 0 14-7l31-34q5-6 13-6h33q7 0 12 6l31 33q6 8 16 8h24"
                                            fill="none" stroke="var(--highlight)" strokeWidth="4" strokeLinecap="round" />
                                        <g stroke="white" strokeWidth="4" fill="var(--deep)">
                                            <circle cx="86" cy="80" r="7" />
                                            <circle cx="217" cy="33" r="6" />
                                        </g>
                                        <g className="route-flag">
                                            <path d="M317 80c-9-12-22-25-22-38a22 22 0 1 1 44 0c0 13-13 26-22 38" fill="white" />
                                            <circle cx="317" cy="42" r="9" fill="var(--accent)" />
                                        </g>
                                    </svg>
                                </div>
                                <div className="panel route-panel">
                                    <RouteSearchForm
                                        key={leg?.id ?? 0}
                                        initialStart={leg?.start}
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
