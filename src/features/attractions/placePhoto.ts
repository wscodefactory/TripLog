export function placePhoto(source: string | null) {
    if (!source) return null;
    try {
        const url = new URL(source, window.location.href);
        if (url.pathname === "/favicon.svg" && url.origin === window.location.origin) return null;
        return source;
    } catch {
        return null;
    }
}
