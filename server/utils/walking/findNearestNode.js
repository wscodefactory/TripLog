import { distanceMeters } from "../distanceMeters.js";

export function findNearestNode(point, coordinates) {
    const location = { lat: point.latitude, lon: point.longitude };

    let nearestId = null;
    let shortestDistance = Infinity;

    for (const id in coordinates) {
        const distance = distanceMeters(location, coordinates[id]);

        if (distance < shortestDistance) {
            shortestDistance = distance;
            nearestId = id;
        }
    }

    return nearestId;
}