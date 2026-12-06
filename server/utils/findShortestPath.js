export function findShortestPath(graph, start, end) {
    const remaining = new Set(Object.keys(graph));

    if (!remaining.has(start) || !remaining.has(end)) return null;

    const distances = new Map([[start, 0]]);
    const previous = new Map();

    while (remaining.size > 0) {
        let current = null;
        let shortest = Infinity;


        for (const node of remaining) {
            const distance = distances.get(node) ?? Infinity;

            if (distance < shortest) {
                shortest = distance;
                current = node;
            }
        }

        if (current === null) return null; 
        if (current === end) break;

        remaining.delete(current);

        for (const edge of graph[current]) {
            if (!remaining.has(edge.to)) continue;

            const candidate = shortest + edge.distance;

            if (candidate < (distances.get(edge.to) ?? Infinity)) {
                distances.set(edge.to, candidate);
                previous.set(edge.to, current);
            }
        }
    }

    const path = [];
    for (let node = end; node !== undefined; node = previous.get(node)) {
        path.push(node);
    }

    return { path: path.reverse(), distance: distances.get(end) };
}