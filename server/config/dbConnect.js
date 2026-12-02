import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
    throw new Error(".env에 Supabase URL과 Publishable Key를 확인해 주세요.");
}

// Express가 요청을 처리하는 동안만 클라이언트 사용
const authOprions = {
    PersistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
};

export function dbConnect(accessToken) {
    const headers = accessToken
    ? { Authorization : `Bearer ${accessToken}` }
    : {};

    return createClient(url, key, {
        auth: {
            persistSession: false, 
            autoRefeshToken: false,
            dectectSessionInUrl: false,
        },
        global: { headers }
    });
}