import { useLanguage } from "../../i18n/useLanguage";
import { useState, type FormEvent } from "react";
import { auth, startLoginExpiry } from "./useAdminSession";
import { startGoogleLogin } from "./googleLogin";
import { authErrorMessage, validateAccountForm, type AccountMessage } from "./accountMessages";

export default function AdminLoginForm({ googleLoginFailed = false }: { googleLoginFailed?: boolean }) {
    const { t } = useLanguage();
    const [message, setMessage] = useState<AccountMessage | null>(
        googleLoginFailed ? "authGoogleSignInFailed" : null,
    );
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);

    async function handleGoogleLogin() {
        if (isSubmitting || isGoogleSigningIn) return;
        setMessage(null);
        setIsGoogleSigningIn(true);
        try {
            await startGoogleLogin();
        } catch {
            setMessage("authGoogleSignInFailed");
        } finally {
            setIsGoogleSigningIn(false);
        }
    }

    async function handleLogin(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (isSubmitting || isGoogleSigningIn) return;
        const issue = validateAccountForm(event.currentTarget);
        setMessage(issue);
        if (issue) return;

        const form = new FormData(event.currentTarget);
        setIsSubmitting(true);
        // try {
        //     const { error } = await auth.auth.signInWithPassword({
        //         email: String(form.get("email") ?? "").trim(),
        //         password: String(form.get("password") ?? ""),
        //     });
        //     if (error) setMessage(authErrorMessage(error, "authSignInFailed"));
        // } catch {
        //     setMessage("authConnectionError");
        // } finally {
        //     setIsSubmitting(false);
        // }

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: String(form.get("email") ?? "").trim(),
                    password: String(form.get("password") ?? ""),
                }),
            });

            const result: {
                code?: string;
                access_token?: string;
                refresh_token?: string;
            } = await response.json();

            if (!response.ok) {
                setMessage(
                    authErrorMessage({ code: result.code, status: response.status }, "authSignInFailed"),
                );
                return;
            }

            if (!result.access_token || !result.refresh_token) {
                setMessage("authSignInFailed");
                return;
            }

            startLoginExpiry();

            const { error } = await auth.auth.setSession({
                access_token: result.access_token,
                refresh_token: result.refresh_token,
            });

            if (error) {
                setMessage(authErrorMessage(error, "authSignInFailed"));
                return;
            }

            window.location.hash = "#home";
        } catch {
            setMessage("authConnectionError");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <form noValidate onSubmit={handleLogin}>
            {/* <h2>관리자 로그인</h2> */}
            <h2>{t("signIn")}</h2>

            <p>
                <label>
                    {t("email")} <input name="email" type="email" autoComplete="username" required />
                </label>
            </p>
            <p>
                <label>
                    {t("password")}{" "}
                    <input name="password" type="password" autoComplete="current-password" required />
                </label>
            </p>
            <button type="submit" disabled={isSubmitting || isGoogleSigningIn}>
                {t(isSubmitting ? "signingIn" : "signIn")}
            </button>
            <button
                className="google-login-button"
                type="button"
                disabled={isSubmitting || isGoogleSigningIn}
                onClick={handleGoogleLogin}
            >
                {t(isGoogleSigningIn ? "signingIn" : "signInWithGoogle")}
            </button>
            <p role="status">{message && t(message)}</p>
        </form>
    );
}
