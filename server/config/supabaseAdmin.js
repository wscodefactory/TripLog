import { createClient } from '@supabase/supabase-js';

const url = process.env.VITE_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;

if (!url || !secretKey) {
    throw new Error("Supabase URL 또는 서버 전용 키를 읽지 못했습니다.");
}

export const supabaseAdmin = createClient(url, secretKey, {
    auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
    },
});