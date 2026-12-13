import { useEffect, useState } from "react";
import {
    createClient,
    type Session
} from "@supabase/supabase-js";
import { createTabAuthStorage } from "./tabAuthStorage";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

export const auth = createClient(
    supabaseUrl,
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    {
        auth: {
            persistSession: true,
            ...createTabAuthStorage(supabaseUrl, window.sessionStorage),
        }
    }
);

export function useAdminSession() {
    const [session, setSession] = useState<Session | null>();

    useEffect(() => {
        const { data } = auth.auth.onAuthStateChange((_event, session) => {
            setSession(session);
        });

        return () => data.subscription.unsubscribe();
    }, []);

    const token = session?.access_token ?? "";
    const isAdmin = Boolean(session && session.user.id === import.meta.env.VITE_ADMIN_USER_ID);
    const savedNickname = session?.user.user_metadata?.nickname;
    const nickname = typeof savedNickname === "string" ? savedNickname : null;

    return { token, isAdmin, nickname, userId: session?.user.id ?? null, sessionReady: session !== undefined };
}
