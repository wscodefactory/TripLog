export function placePhoto(source: string | null) {
    if (!source) return null;
    try {
        const url = new URL(source, window.location.href);
        const appHost = url.origin === window.location.origin || ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
        if (appHost && ["/favicon.svg", "/triplog-mark.svg"].includes(url.pathname)) return null;
        return source;
    } catch {
        return null;
    }
}

export function coverPhoto(place: { image_url: string | null; image_urls?: string[] }) {
    return placePhoto(place.image_url) ?? place.image_urls?.find(url => placePhoto(url)) ?? null;
}
