import { supabase, createLoginClient } from "../config/dbConnect.js";
import { supabaseAdmin } from "../config/supabaseAdmin.js";
import { authDb } from "../config/authDb.js";
import { findLoginPasswordHash } from "../models/authModel.js";
import { hashPassword, comparePassword } from "../services/passwordService.js";

export async function signUp(req, res) {
    const { email, password, nickname } = req.body ?? {};

    if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({ code: "email_address_invalid" });
    }

    if (typeof nickname !== "string" || !nickname.trim()) {
        return res.status(400).json({ code: "nickname_required" });
    }

    if (
        typeof password !== "string" ||
        Array.from(password).length < 8 ||
        Buffer.byteLength(password, "utf8") > 72
    ) {
        return res.status(400).json({ code: "weak_password" });
    }

    const cleanEmail = email.trim();

    try {
        const passwordHash = await hashPassword(password);

        const { error: createError } = await supabaseAdmin.auth.admin.createUser({
            email: cleanEmail,
            password_hash: passwordHash,
            email_confirm: false,
            user_metadata: { nickname: nickname.trim() },
        });

        const duplicateEmail =
            createError?.code === "email_exists" || createError?.code === "user_already_exists";

        if (createError && !duplicateEmail) {
            if (createError.code === "email_address_invalid") {
                return res.status(400).json({ code: "email_address_invalid" });
            }
            return res.status(502).json({ code: "signup_failed" });
        }

        const { error: mailError } = await supabase.auth.resend({
            type: "signup",
            email: cleanEmail,
        });

        if (mailError) {
            const status = mailError.status === 429 ? 429 : 502;
            return res.status(status).json({
                code: mailError.code ?? "confirmation_email_failed",
            });
        }

        return res.status(202).json({ confirmationRequired: true });
    } catch {
        return res.status(500).json({ code: "signup_failed" });
    }
}

export async function signIn(req, res) {
    const { email, password } = req.body ?? {};

    if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
        return res.status(400).json({ code: "invalid_credentials" });
    }

    const client = createLoginClient();
    let discardSession = false;

    try {
        const { data, error } = await client.auth.signInWithPassword({
            email: email.trim(),
            password,
        });

        if (error) {
            const status = error.code === "invalid_credentials" ? 401 : error.status;
            return res
                .status(status >= 400 && status <= 599 ? status : 502)
                .json({ code: error.code ?? "signin_failed" });
        }

        const { session, user } = data;
        if (!session) {
            return res.status(502).json({ code: "signin_failed" });
        }
        discardSession = true;

        const { data: verified, error: claimsError } = await client.auth.getClaims(session.access_token);

        const claims = verified?.claims;
        if (claimsError || !claims?.session_id || claims.sub !== user?.id) {
            return res.status(502).json({ code: "signin_failed" });
        }

        const storedHash = await findLoginPasswordHash(authDb, claims.sub, claims.session_id);

        if (!storedHash || !(await comparePassword(password, storedHash))) {
            return res.status(401).json({ code: "invalid_credentials" });
        }

        res.set("Cache-Control", "no-store");
        discardSession = false;
        return res.json({ access_token: session.access_token, refresh_token: session.refresh_token });
    } catch {
        return res.status(500).json({ code: "signin_failed" });
    } finally {
        if (discardSession) {
            await client.auth.signOut({ scope: "local" }).catch(() => {});
        }
    }
}
