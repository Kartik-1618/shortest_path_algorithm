export function floydWarshall(graph, start, end) {
    const steps = [];
    const nodes = Object.keys(graph);
    const n = nodes.length;
    const dist = {};
    const next = {};

    // Initialize
    nodes.forEach(i => {
        dist[i] = {};
        next[i] = {};
        nodes.forEach(j => {
            dist[i][j] = i === j ? 0 : Infinity;
            next[i][j] = null;
        });
    });

    // Fill initial edges
    nodes.forEach(node => {
        const neighbors = graph[node] || [];
        neighbors.forEach(neighbor => {
            dist[node][neighbor.node] = neighbor.weight;
            next[node][neighbor.node] = neighbor.node;
        });
    });

    // Floyd-Warshall
    nodes.forEach(k => {
        nodes.forEach(i => {
            nodes.forEach(j => {
                if (dist[i][k] !== Infinity && dist[k][j] !== Infinity) {
                    const newDist = dist[i][k] + dist[k][j];
                    if (newDist < dist[i][j]) {
                        dist[i][j] = newDist;
                        next[i][j] = next[i][k];

                        steps.push({
                            type: 'update',
                            from: i,
                            to: j,
                            via: k,
                            distance: newDist
                        });
                    }
                }
            });
        });
    });

    // Reconstruct path
    const path = [];
    if (dist[start][end] !== Infinity) {
        let current = start;
        while (current !== end) {
            path.push(current);
            current = next[current][end];
            if (!current) break;
        }
        if (current === end) path.push(end);
    }

    return {
        distance: dist[start][end],
        path,
        steps,
        visited: n * n // Approximation for complexity visual
    };
}
