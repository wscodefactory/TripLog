import type { accountTranslations } from "../../i18n/accountTranslations";

export type AccountMessage = keyof typeof accountTranslations.ko | "checkCredentials" | "sessionExpired";

const requiredMessages = {
    nickname: "nicknameRequired",
    email: "emailRequired",
    password: "passwordRequired",
    passwordConfirm: "confirmationRequired",
} as const;

export function validateAccountForm(form: HTMLFormElement): AccountMessage | null {
    for (const field of form.querySelectorAll<HTMLInputElement>("input[required]")) {
        const value = field.type === "password" ? field.value : field.value.trim();
        const message = requiredMessages[field.name as keyof typeof requiredMessages];
        if (!value && message) {
            field.focus();
            return message;
        }
        if (field.type === "email" && field.validity.typeMismatch) {
            field.focus();
            return "invalidEmail";
        }
    }
    return null;
}

// 서버 오류는 고정된 코드로 판별하고 화면 문구는 현재 언어로 렌더링해요.
export function authErrorMessage(error: { code?: string; status?: number; name?: string }, fallback: AccountMessage): AccountMessage {
    switch (error.code) {
        case "invalid_credentials": return "checkCredentials";
        case "email_not_confirmed": return "authUnconfirmedEmail";
        case "weak_password": return "authWeakPassword";
        case "email_exists":
        case "user_already_exists": return "authEmailInUse";
        case "email_address_invalid": return "invalidEmail";
        case "signup_disabled":
        case "email_provider_disabled": return "authSignUpUnavailable";
        case "session_not_found":
        case "refresh_token_not_found": return "sessionExpired";
        case "over_email_send_rate_limit":
        case "over_request_rate_limit": return "authTooManyRequests";
        case "request_timeout": return "authConnectionError";
    }
    if (error.status === 429) return "authTooManyRequests";
    if (error.name === "AuthRetryableFetchError") return "authConnectionError";
    return fallback;
}
