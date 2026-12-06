const maxDatabaseId = 9223372036854775807n;

export function isValidId(value) {
    return /^[1-9]\d*$/.test(value) && BigInt(value) <= maxDatabaseId;
}

export function getBearerToken(req) {
    return req.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
}
