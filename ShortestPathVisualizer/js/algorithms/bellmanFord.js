export function bellmanFord(graph, start, end) {
    const steps = [];
    const distances = {};
    const previous = {};
    const nodes = Object.keys(graph);

    // Initialize
    nodes.forEach(node => {
        distances[node] = Infinity;
        previous[node] = null;
    });
    distances[start] = 0;

    // Relax edges V-1 times
    for (let i = 0; i < nodes.length - 1; i++) {
        nodes.forEach(node => {
            const neighbors = graph[node] || [];
            neighbors.forEach(neighbor => {
                const distance = distances[node] + neighbor.weight;

                if (distances[node] !== Infinity && distance < distances[neighbor.node]) {
                    distances[neighbor.node] = distance;
                    previous[neighbor.node] = node;

                    steps.push({
                        type: 'relax',
                        edge: `${node}-${neighbor.node}`,
                        distance: distance,
                        iteration: i + 1
                    });
                }
            });
        });
    }

    // Check for negative cycles
    let hasNegativeCycle = false;
    nodes.forEach(node => {
        const neighbors = graph[node] || [];
        neighbors.forEach(neighbor => {
            if (distances[node] !== Infinity &&
                distances[node] + neighbor.weight < distances[neighbor.node]) {
                hasNegativeCycle = true;
            }
        });
    });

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
        visited: nodes.length,
        hasNegativeCycle
    };
}
