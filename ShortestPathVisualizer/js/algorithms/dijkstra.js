import { PriorityQueue } from '../utils.js';

export function dijkstra(graph, start, end) {
    const steps = [];
    const distances = {};
    const previous = {};
    const pq = new PriorityQueue();
    const visited = new Set();

    // Initialize
    Object.keys(graph).forEach(node => {
        distances[node] = Infinity;
        previous[node] = null;
    });
    distances[start] = 0;
    pq.enqueue(start, 0);

    while (!pq.isEmpty()) {
        const { val: current } = pq.dequeue();

        if (visited.has(current)) continue;
        visited.add(current);

        steps.push({ type: 'visit', node: current });

        if (current === end) break;

        const neighbors = graph[current] || [];
        neighbors.forEach(neighbor => {
            const distance = distances[current] + neighbor.weight;

            if (distance < distances[neighbor.node]) {
                distances[neighbor.node] = distance;
                previous[neighbor.node] = current;
                pq.enqueue(neighbor.node, distance);

                steps.push({
                    type: 'relax',
                    edge: `${current}-${neighbor.node}`,
                    distance: distance
                });
            }
        });
    }

    // Reconstruct path
    const path = [];
    let current = end;
    while (current) {
        path.unshift(current);
        current = previous[current];
    }

    return {
        distance: distances[end],
        path: distances[end] !== Infinity ? path : [],
        steps,
        visited: visited.size
    };
}
