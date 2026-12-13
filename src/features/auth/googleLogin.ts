import { createClient } from "@supabase/supabase-js";
import { auth, loginExpiryKey, startLoginExpiry } from "./useAdminSession";
import { createTabAuthStorage } from "./tabAuthStorage";

const pendingKey = "triplog-google-login-pending";
let googleAuth: ReturnType<typeof createGoogleAuth> | undefined;

// Google 인증 코드는 별도 클라이언트에서 교환해요. 기존 이메일 인증 흐름은 그대로 사용해요.
function createGoogleAuth() {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const { storage, storageKey } = createTabAuthStorage(supabaseUrl, window.sessionStorage, "-google");

    return createClient(
        supabaseUrl,
        import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        {
            auth: {
                flowType: "pkce",
                storageKey,
                storage: {
                    ...storage,
                    setItem(key, value) {
                        // 콜백에 필요한 PKCE 값만 보관하고 세션은 TripLog에 저장해요.
                        if (key !== storageKey) storage.setItem(key, value);
                    },
                },
                autoRefreshToken: false,
                detectSessionInUrl: false,
            },
        },
    ).auth;
}

export async function startGoogleLogin() {
    googleAuth ??= createGoogleAuth();
    const { data, error } = await googleAuth.signInWithOAuth({
        provider: "google",
        options: {
            redirectTo: new URL("/", window.location.origin).href,
            skipBrowserRedirect: true,
        },
    });

    if (error) throw error;
    if (!data.url || !data.flowId) throw new Error("Google authorization URL or flow ID is missing");

    sessionStorage.setItem(pendingKey, data.flowId);
    window.location.assign(data.url);
}

type GoogleLoginResult = "signedIn" | "chooseNickname" | "failed";

function getGoogleCallback() {
    const flowId = sessionStorage.getItem(pendingKey);
    if (!flowId) return null;

    const url = new URL(window.location.href);
    const hashParams = new URLSearchParams(url.hash.slice(1));
    if (url.searchParams.has("error") || hashParams.has("error")) return { code: null, flowId };

    const code = url.searchParams.get("code");
    return code ? { code, flowId } : null;
}

export function hasGoogleLoginCallback() {
    return getGoogleCallback() !== null;
}

let googleCallbackResult: Promise<GoogleLoginResult> | undefined;

export function finishGoogleLogin() {
    // StrictMode에서 다시 실행돼도 한 번만 인증 코드를 교환해요.
    googleCallbackResult ??= exchangeGoogleSession();
    return googleCallbackResult;
}

async function exchangeGoogleSession(): Promise<GoogleLoginResult> {
    const callback = getGoogleCallback();
    sessionStorage.removeItem(pendingKey);
    if (!callback?.code) return "failed";

    try {
        googleAuth ??= createGoogleAuth();
        const { data, error } = await googleAuth.exchangeCodeForSession(callback.code, { flowId: callback.flowId });
        if (error || !data.session) return "failed";

        const previousExpiry = sessionStorage.getItem(loginExpiryKey);
        // 앱이 세션을 감지하기 전에 만료 시각을 기록해야 바로 로그아웃되지 않아요.
        startLoginExpiry();

        try {
            const result = await auth.auth.setSession({
                access_token: data.session.access_token,
                refresh_token: data.session.refresh_token,
            });

            if (result.error || !result.data.user) throw new Error("Could not save the Google session");

            const nickname: unknown = result.data.user.user_metadata.nickname;
            return typeof nickname === "string" && nickname.trim() ? "signedIn" : "chooseNickname";
        } catch {
            if (previousExpiry === null) sessionStorage.removeItem(loginExpiryKey);
            else sessionStorage.setItem(loginExpiryKey, previousExpiry);
            return "failed";
        }
    } catch {
        return "failed";
    }
}
