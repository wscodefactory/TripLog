import { createClient } from "@supabase/supabase-js";

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
    throw new Error("Supabase URL과 Key를 읽지 못했습니다.");
}

export const supabase = createClient(url, key);

export function getUserClient(token) {
    return createClient(url, key, {
        accessToken: async () => token,
    });
}

export function createLoginClient() {
    return createClient(url, key, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
        },
    });
}