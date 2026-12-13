export async function findLoginPasswordHash(db, userId, sessionId) {
    const result = await db.query(
        `SELECT triplog_private.login_password_hash($1::uuid, $2::uuid) AS password_hash`, [userId, sessionId] 
    );

    return result.rows[0]?.password_hash ?? null;
}