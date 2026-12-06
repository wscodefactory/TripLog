const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(degrees) {
    return degrees * Math.PI / 180;
}

export function distanceMeters(from, to) {
    const lat1 = toRadians(from.lat);
    const lat2 = toRadians(to.lat);
    const deltaLat = toRadians(to.lat - from.lat);
    const deltaLon = toRadians(to.lon - from.lon);

    const a =
        Math.sin(deltaLat / 2) ** 2 +
        Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;

    const boundedA = Math.min(1, Math.max(0, a));
    return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(boundedA));
}