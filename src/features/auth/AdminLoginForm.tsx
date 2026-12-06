import { useLanguage } from "../../i18n/LanguageProvider";
import { useState, type FormEvent } from "react";
import { auth } from "./useAdminSession";
import { authErrorMessage, validateAccountForm, type AccountMessage } from "./accountMessages";

export default function AdminLoginForm() {
    const { t } = useLanguage();
    const [message, setMessage] = useState<AccountMessage | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleLogin(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (isSubmitting) return;
        const issue = validateAccountForm(event.currentTarget);
        setMessage(issue);
        if (issue) return;

        const form = new FormData(event.currentTarget);
        setIsSubmitting(true);
        try {
            const { error } = await auth.auth.signInWithPassword({
                email: String(form.get("email") ?? "").trim(),
                password: String(form.get("password") ?? ""),
            });
            if (error) setMessage(authErrorMessage(error, "authSignInFailed"));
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
                    {t("password")} <input name="password" type="password" autoComplete="current-password" required />
                </label>
            </p>
            <button type="submit" disabled={isSubmitting}>{t(isSubmitting ? "signingIn" : "signIn")}</button>
            <p role="status">{message && t(message)}</p>
        </form>
    );
}
