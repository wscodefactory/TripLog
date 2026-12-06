export function validateCoordinates(latitude, longitude) {
    if (latitude != null && (
        !Number.isFinite(latitude) || latitude < -90 || latitude > 90
    )) {
        return "위도는 -90부터 90 사이의 숫자로 입력해 주세요.";
    }

    if (longitude != null && (
        !Number.isFinite(longitude) || longitude < -180 || longitude > 180
    )) {
        return "경도는 -180부터 180 사이의 숫자로 입력해 주세요.";
    }

    return null;
}

export function validateRoutePoints(start, end) {
    for (const point of [start, end]) {
        if (point?.latitude == null || point?.longitude == null) {
            return "출발지와 도착지를 선택해 주세요.";
        }

        const message = validateCoordinates(point.latitude, point.longitude);
        if (message) return message;
    }
    return null;
}
