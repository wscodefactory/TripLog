import { useState } from "react";
import { RequestPassword } from "./PasswordRecovery";
import AdminLoginForm from "./AdminLoginForm";
import SignUpForm from "./SignUpForm";
import { auth, useAdminSession } from "./useAdminSession";
import { Logo } from "../../components/ui/Icons";
import NicknameEditForm from "./NicknameEditForm";
import { useLanguage } from "../../i18n/useLanguage";
import { authErrorMessage, type AccountMessage } from "./accountMessages";

function AccountForm({ googleLoginFailed }: { googleLoginFailed: boolean }) {
    const { t } = useLanguage();
    const [showSignUp, setShowSignUp] = useState(false);

    return (
        <section className="auth-layout">
            <div className="auth-cover">
                <Logo/>
                <div><small className="kicker">{t("accountCoverKicker")}</small>
                    <h2>{t("accountCoverFirst")}<br/>{t("accountCoverSecond")}</h2>
                    <p>{t("accountCoverIntro")}<br/>{t("accountCoverOutro")}</p>
                </div>
            </div>
            <div className="auth-content">
                <a className="back-link" href="#home">←　{t("accountBack")}</a>
                <small className="kicker">{t("accountKicker")}</small>
                <h1>{t(showSignUp ? "accountJoinHeading" : "accountWelcome")}</h1>
                <p>{t("accountIntro")}</p>
                <div className="auth-tabs">
                    <button aria-pressed={!showSignUp} onClick={() => setShowSignUp(false)}>{t("signIn")}</button>
                    <button aria-pressed={showSignUp} onClick={() => setShowSignUp(true)}>{t("signUp")}</button>
                </div>
                {showSignUp ? <SignUpForm /> : <AdminLoginForm googleLoginFailed={googleLoginFailed} />}
                {!showSignUp && <RequestPassword />}
                <a className="pill" href="#home">{t("browseDestinations")}　→</a>
            </div>
        </section>
    );
}

export default function AdminAccount({ googleResult = null, nicknameSetup = false }: {
    googleResult?: string | null;
    nicknameSetup?: boolean;
}) {
    const { t } = useLanguage();
    const { token, isAdmin, nickname, sessionReady } = useAdminSession();
    const [signingOut, setSigningOut] = useState(false);
    const [message, setMessage] = useState<AccountMessage | null>(null);

    async function handleSignOut() {
        if (signingOut) return;
        setSigningOut(true);
        setMessage(null);
        try {
            const { error } = await auth.auth.signOut();
            if (error) setMessage(authErrorMessage(error, "authSignOutFailed"));
        } catch {
            setMessage("authConnectionError");
        } finally {
            setSigningOut(false);
        }
    }

    if (!sessionReady) return <p role="status">{t("journalCheckingSession")}</p>;
    if (!token) {
        // return <AdminLoginForm />;
        return <AccountForm googleLoginFailed={googleResult === "failed"} />;
    }

    return (
        <section className="panel">
            <h1>{t(nicknameSetup ? "nicknameSetupHeading" : "myAccount")}</h1>
            {/* <p>닉네임: <strong>{nickname || "미설정"}</strong></p> */}
            <NicknameEditForm
                currentNickname={nickname}
                onSetupComplete={nicknameSetup ? () => window.location.replace("#home") : undefined}
            />
            {isAdmin && <p>{t("adminSignedIn")}</p>}
            <button type="button" disabled={signingOut} onClick={handleSignOut}>
                {t(signingOut ? "signingOut" : "signOut")}
            </button>
            {message && <p role="alert">{t(message)}</p>}
        </section>
    );
}
