// 누적 거리가 가장 짧은 후보를 루트에 두는 이진 최소 힙이에요.
function enqueue(heap, entry) {
    let index = heap.length;
    heap.push(entry);
    while (index > 0) {
        const parent = Math.floor((index - 1) / 2);
        if (heap[parent].distance <= entry.distance) break;
        heap[index] = heap[parent];
        index = parent;
    }
    heap[index] = entry;
}

function takeNearest(heap) {
    const nearest = heap[0];
    const last = heap.pop();
    if (!heap.length) return nearest;

    let index = 0;
    while (index * 2 + 1 < heap.length) {
        let child = index * 2 + 1;
        if (child + 1 < heap.length && heap[child + 1].distance < heap[child].distance) child++;
        if (last.distance <= heap[child].distance) break;
        heap[index] = heap[child];
        index = child;
    }
    heap[index] = last;
    return nearest;
}

export function findShortestPath(graph, start, end) {
    if (!Object.hasOwn(graph, start) || !Object.hasOwn(graph, end)) return null;

    const distances = new Map([[start, 0]]);
    const previous = new Map();
    const queue = [{ node: start, distance: 0 }];
    while (queue.length) {
        const { node, distance } = takeNearest(queue);
        if (distance !== distances.get(node)) continue;
        if (node === end) {
            const path = [];
            for (let id = end; id !== undefined; id = previous.get(id)) path.push(id);
            return { path: path.reverse(), distance };
        }
        for (const edge of graph[node]) {
            const candidate = distance + edge.distance;
            if (candidate >= (distances.get(edge.to) ?? Infinity)) continue;
            distances.set(edge.to, candidate);
            previous.set(edge.to, node);
            enqueue(queue, { node: edge.to, distance: candidate });
        }
    }
    return null;
}
