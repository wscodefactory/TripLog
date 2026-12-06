import { useEffect, useState } from "react";
import {
    createClient,
    type Session
} from "@supabase/supabase-js";

export const auth = createClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);

export function useAdminSession() {
    const [session, setSession] = useState<Session | null>(null);

    useEffect(() => {
        const { data } = auth.auth.onAuthStateChange((_event, session) => {
            setSession(session);
        });

        return () => data.subscription.unsubscribe();
    }, []);

    const token = session?.access_token ?? "";
    const isAdmin = session !== null && session.user.id === import.meta.env.VITE_ADMIN_USER_ID;

    return { token, isAdmin };
}