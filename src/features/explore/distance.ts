type Location = {latitude: number | null; longitude: number | null};

export function distanceMeters(a: Location, b: Location) {
    if (a.latitude == null || a.longitude == null || b.latitude == null || b.longitude == null) return Infinity;
    const rad = Math.PI / 180;
    const h = Math.sin((b.latitude - a.latitude) * rad / 2) ** 2 +
        Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin((b.longitude - a.longitude) * rad / 2) ** 2;
    return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
}
