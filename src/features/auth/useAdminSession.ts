import { useEffect, useState } from "react";
import { createClient, type Session } from "@supabase/supabase-js";
import { createTabAuthStorage } from "./tabAuthStorage";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

export const loginExpiryKey = "triplog-login-expires-at";

export function startLoginExpiry() {
    sessionStorage.setItem(loginExpiryKey, String(Date.now() + 30 * 60 * 1000));
}

// 복구 링크의 세션은 일반 로그인 탭에 저장하지 않아요.
const callback = new URLSearchParams(window.location.hash.slice(1));
export const recovery = callback.get("type") === "recovery" || callback.get("error_code") === "otp_expired";

export const auth = createClient(supabaseUrl, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: {
        persistSession: !recovery,
        ...(recovery ? { storageKey: "triplog-recovery-" + crypto.randomUUID(), autoRefreshToken: false }
            : createTabAuthStorage(supabaseUrl, window.sessionStorage)),
    },
});

export function useAdminSession() {
    const [session, setSession] = useState<Session | null>();

    useEffect(() => {
        const { data } = auth.auth.onAuthStateChange((_event, session) => {
            setSession(session);
        });

        return () => data.subscription.unsubscribe();
    }, []);

    const token = session?.access_token ?? "";
    const adminId = import.meta.env.VITE_ADMIN_USER_ID;
    const isAdmin = Boolean(token && adminId && session?.user.id === adminId);
    const savedNickname = session?.user.user_metadata?.nickname;
    const nickname = typeof savedNickname === "string" ? savedNickname.trim() || null : null;
    const providers = session?.user.app_metadata.providers;
    const hasGoogleIdentity =
        session?.user.app_metadata.provider === "google" ||
        (Array.isArray(providers) && providers.includes("google")) ||
        session?.user.identities?.some((identity) => identity.provider === "google");
    const requiresNickname = Boolean(token && hasGoogleIdentity && !nickname);

    return {
        token,
        isAdmin,
        nickname,
        requiresNickname,
        userId: session?.user.id ?? null,
        sessionReady: session !== undefined,
    };
}
