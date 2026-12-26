import { useEffect, useState } from "react";
import { useLanguage } from "../../i18n/useLanguage";
import { auth } from "./useAdminSession";
import { authErrorMessage, type AccountMessage } from "./accountMessages";

export function RequestPassword() {
    const {t} = useLanguage();
    const [busy,setBusy] = useState(false);
    const [status,setStatus] = useState<AccountMessage|"checkRecovery"|null>(null);
    return <details className="trip-tool">
        <summary>{t("forgotPassword")}</summary>
        <form onSubmit={async e => {
            e.preventDefault();
            if (busy) return;
            const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
            setBusy(true);
            setStatus(null);
            try {
                const {error} = await auth.auth.resetPasswordForEmail(email,{redirectTo: window.location.origin + "/"});
                setStatus(error ? authErrorMessage(error,"authConnectionError") : "checkRecovery");
            } catch {setStatus("authConnectionError");}
            finally {setBusy(false);}
        }}>
            <label>{t("email")}<input type="email" name="email" autoComplete="email" required /></label>
            <button type="submit" disabled={busy}>{t("sendReset")}</button>
            {status && <p role="status">{t(status)}</p>}
        </form>
    </details>;
}

export function ResetPassword() {
    const {t} = useLanguage();
    const [state,setState] = useState<"loading"|"ready"|"expired"|"done">("loading");
    const [busy,setBusy] = useState(false);
    const [message,setMessage] = useState<AccountMessage|"passwordLength"|"resetFailed"|null>(null);
    useEffect(() => {
        let active = true;
        void auth.auth.getSession().then(({data}) => {
            if (!active) return;
            window.history.replaceState(null,"","/");
            setState(data.session ? "ready" : "expired");
        });
        return () => {active = false;};
    },[]);
    return <main className="account-setup"><section className="panel auth-content">
        <h1>{t("resetPass")}</h1>
        {state === "ready" ? <form onSubmit={async e => {
            e.preventDefault();
            if (busy) return;
            const fields = new FormData(e.currentTarget);
            const password = String(fields.get("password") ?? "");
            if (password !== fields.get("passwordConfirm")) return setMessage("passwordMismatch");
            if (Array.from(password).length < 8 || new TextEncoder().encode(password).length > 72)
                return setMessage("passwordLength");
            setBusy(true);
            try {
                const {error} = await auth.auth.updateUser({password});
                if (error) {
                    setMessage(error.code === "weak_password" ? "authWeakPassword" : "resetFailed");
                    return;
                }
                setState("done");
                await auth.auth.signOut({scope:"local"});
            } catch {setMessage("authConnectionError");}
            finally {setBusy(false);}
        }}>
            <label>{t("password")}<input name="password" type="password" required autoComplete="new-password"/></label>
            <label>{t("confirmPassword")}<input name="passwordConfirm" type="password" required autoComplete="new-password"/></label>
            <button type="submit" disabled={busy}>{t("resetPass")}</button>
            {message && <p role="alert">{t(message)}</p>}
        </form> : <p role="status">{t(state === "done" ? "resetDone" : state === "loading" ? "pageLoading" : "expiredReset")}</p>}
        <button className="pill" disabled={busy} onClick={() => window.location.replace("/?login=1#account")}>{t("signIn")}</button>
    </section></main>;
}
