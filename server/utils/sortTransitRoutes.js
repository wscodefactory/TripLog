const sortFields = new Map([
    ["distance", ["totalDistance", "totalTime", "transfers"]],
    ["transfers", ["transfers", "totalTime", "totalDistance"]],
    ["time", ["totalTime", "transfers", "totalDistance"]],
]);

export function sortTransitRoutes(routes, criterion) {
    const fields = sortFields.get(criterion);

    if (!fields) {
        throw new Error("알 수 없는 경로 정렬 기준이에요.");
    }

    return [...routes].sort((a, b) => {
        for (const field of fields) {
            const difference = a.properties[field] - b.properties[field];

            if (difference !== 0) return difference;
        }

        return 0;
    });
}