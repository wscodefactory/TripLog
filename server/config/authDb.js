import { readFileSync } from "node:fs";
import pg from "pg";

const connectionString = process.env.TRIPLOG_AUTH_DATABASE_URL;

if (!connectionString) {
    throw new Error("TripLOG_AUTH_DATABASE_URL을 확인해주세요.");
}

const ca = readFileSync(new URL("./supabase-ca.crt", import.meta.url), "utf8");

export const authDb = new pg.Pool({
    connectionString,
    ssl: { ca, rejectUnauthorized: true },
    connectionTimeoutMillis: 8000,
});

authDb.on("error", (error) => {
    console.error("로그인 DB의 유휴 연결 오류:", error.code);
});