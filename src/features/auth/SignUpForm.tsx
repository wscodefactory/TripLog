import { useState, type FormEvent } from "react";
// import { auth } from "./useAdminSession";
import { useLanguage } from "../../i18n/useLanguage";
import { authErrorMessage, validateAccountForm, type AccountMessage } from "./accountMessages";

export default function SignUpForm() {
    const { t } = useLanguage();
    const [message, setMessage] = useState<AccountMessage | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSubmitting) return;

        const form = event.currentTarget;
        const issue = validateAccountForm(form);
        if (issue) {
            setMessage(issue);
            return;
        }
        const formData = new FormData(form);
        const nickname = String(formData.get("nickname") ?? "").trim();
        const email = String(formData.get("email") ?? "").trim();
        const password = String(formData.get("password") ?? "");
        const passwordConfirm = String(formData.get("passwordConfirm") ?? "");

        if (password !== passwordConfirm) {
            setMessage("passwordMismatch");
            return;
        }

        setIsSubmitting(true);
        setMessage(null);

        // try {
        //     const { data, error } = await auth.auth.signUp({ email, password, options: { data: { nickname } } });

        //     if (error) {
        //         setMessage(authErrorMessage(error, "authSignUpFailed"));
        //         return;
        //     }

        //     form.reset();
        //     setMessage(data.session
        //         ? "accountCreated"
        //         : "confirmSignUpEmail"
        //     );
        // } catch {
        //     setMessage("authConnectionError");
        // } finally {
        //     setIsSubmitting(false);
        // }

        try {
            const response = await fetch("/api/auth/signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password, nickname }),
            });

            const result: { code?: string; confirmationRequired?: boolean; message?: string } =
                await response.json();

            if (!response.ok) {
                if (result.code === "nickname_required") {
                    setMessage("nicknameRequired");
                } else {
                    setMessage(
                        authErrorMessage(
                            { code: result.code, status: response.status },
                            "authSignUpFailed",
                        ),
                    );
                }
                return;
            }

            if (result.confirmationRequired !== true) {
                setMessage("authSignUpFailed");
                return;
            }

            form.reset();
            setMessage("confirmSignUpEmail");
        } catch {
            setMessage("authConnectionError");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <form noValidate onSubmit={handleSubmit}>
            <h2>{t("signUp")}</h2>
            <p>
                <label>
                    {t("nickname")}
                    <input
                        name="nickname"
                        type="text"
                        autoComplete="nickname"
                        placeholder={t("chooseNickname")}
                        required
                    />
                </label>
            </p>
            <p>
                <label>
                    {t("email")}
                    <input name="email" type="email" autoComplete="email" required />
                </label>
            </p>
            <p>
                <label>
                    {t("password")}
                    <input name="password" type="password" autoComplete="new-password" required />
                </label>
            </p>
            <p>
                <label>
                    {t("confirmPassword")}
                    <input name="passwordConfirm" type="password" autoComplete="new-password" required />
                </label>
            </p>

            <button type="submit" disabled={isSubmitting}>
                {t(isSubmitting ? "signingUp" : "signUp")}
            </button>
            <p role="status">{message && t(message)}</p>
        </form>
    );
}
