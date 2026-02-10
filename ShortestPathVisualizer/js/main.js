import { graphData, drawGraph } from './graph.js';
import { dijkstra } from './algorithms/dijkstra.js';
import { bellmanFord } from './algorithms/bellmanFord.js';
import { floydWarshall } from './algorithms/floydWarshall.js';

// ============================================
// CANVAS & STATE
// ============================================
const canvas = document.getElementById('graphCanvas');
const ctx = canvas.getContext('2d');
let mode = 'none';
let selectedNode = null;
let draggedNode = null;
let edgeStartNode = null; // New state for dragging edges
let nodeCounter = 0;
let animationSpeed = 500;
let isAnimating = false;

// ============================================
// INITIALIZATION
// ============================================
function resizeCanvas() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    drawGraph(canvas, ctx); // Pass canvas and ctx
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// ============================================
// ANIMATION ENGINE
// ============================================
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

document.getElementById('speedSlider').addEventListener('input', (e) => {
    const speed = parseInt(e.target.value);
    document.getElementById('speedValue').textContent = speed + 'x';
    animationSpeed = 1000 / speed;
});

async function animate(steps, algorithm, startNode, endNode) {
    if (isAnimating) return;
    isAnimating = true;

    const startTime = performance.now();

    // Reset colors
    graphData.nodes.forEach(node => node.color = '#3b82f6');
    graphData.edges.forEach(edge => {
        edge.color = '#64748b';
        edge.width = 2;
    });

    // Mark start and end
    const start = graphData.getNode(startNode);
    const end = graphData.getNode(endNode);
    if (start) start.color = '#ef4444';
    if (end) end.color = '#ef4444';

    drawGraph(canvas, ctx);

    document.getElementById('infoStatus').textContent = 'Running...';

    // Animate steps
    for (let step of steps) {
        if (step.type === 'visit') {
            const node = graphData.getNode(step.node);
            if (node && node.id !== startNode && node.id !== endNode) {
                node.color = '#fbbf24';
            }
        } else if (step.type === 'relax') {
            const [from, to] = step.edge.split('-');
            const edge = graphData.edges.find(e => e.from === from && e.to === to);
            if (edge) {
                edge.color = '#fb923c';
                edge.width = 3;
            }
            const node = graphData.getNode(to);
            if (node && node.id !== startNode && node.id !== endNode) {
                node.color = '#fb923c';
            }
        }

        drawGraph(canvas, ctx);
        await delay(animationSpeed);
    }

    const endTime = performance.now();
    const timeTaken = ((endTime - startTime) / 1000).toFixed(3);

    document.getElementById('infoStatus').textContent = 'Completed';
    document.getElementById('infoTime').textContent = timeTaken + ' s';

    isAnimating = false;
}

function highlightPath(path) {
    // Highlight path nodes
    path.forEach(nodeId => {
        const node = graphData.getNode(nodeId);
        if (node) node.color = '#10b981';
    });

    // Highlight path edges
    for (let i = 0; i < path.length - 1; i++) {
        const edge = graphData.edges.find(e =>
            e.from === path[i] && e.to === path[i + 1]
        );
        if (edge) {
            edge.color = '#10b981';
            edge.width = 4;
        }
    }

    drawGraph(canvas, ctx);
}

// ============================================
// USER INTERACTION
// ============================================
function updateModeIndicator() {
    const indicator = document.getElementById('modeIndicator');
    if (mode === 'addNode') {
        indicator.textContent = 'Mode: Add Node (Click canvas)';
        indicator.style.display = 'block';
    } else if (mode === 'addEdge') {
        indicator.textContent = 'Mode: Add Edge (Drag from one node to another)';
        indicator.style.display = 'block';
    } else {
        indicator.style.display = 'none';
    }
}

document.getElementById('addNodeBtn').addEventListener('click', () => {
    mode = 'addNode';
    updateModeIndicator();
});

document.getElementById('addEdgeBtn').addEventListener('click', () => {
    mode = 'addEdge';
    selectedNode = null;
    updateModeIndicator();
});

document.getElementById('clearBtn').addEventListener('click', () => {
    if (confirm('Clear entire graph?')) {
        graphData.clear();
        nodeCounter = 0;
        resetInfo();
        drawGraph(canvas, ctx);
    }
});

document.getElementById('resetBtn').addEventListener('click', () => {
    graphData.nodes.forEach(node => node.color = '#3b82f6');
    graphData.edges.forEach(edge => {
        edge.color = '#64748b';
        edge.width = 2;
    });
    drawGraph(canvas, ctx);
    document.getElementById('infoStatus').textContent = 'Ready';
});

// Canvas Interactions
function findNodeAt(x, y) {
    return graphData.nodes.find(node => {
        const dx = node.x - x;
        const dy = node.y - y;
        return Math.sqrt(dx * dx + dy * dy) <= 20;
    });
}

canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (mode === 'addNode') {
        const nodeId = String.fromCharCode(65 + nodeCounter); // Standard A, B, C...
        // Check collision
        if (findNodeAt(x, y)) return;

        nodeCounter++;
        graphData.addNode(nodeId, x, y);
        drawGraph(canvas, ctx);
        // Keep mode active or reset? User usually wants to add multiple. 
        // Instructions imply "manually clicking... for add nodes". 
        // Let's keep it active.
    }
});

canvas.addEventListener('mousedown', (e) => {
    // If animating, ignore
    if (isAnimating) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const node = findNodeAt(x, y);

    if (mode === 'addEdge') {
        if (node) {
            edgeStartNode = node;
        }
    } else if (mode === 'none') {
        if (node) {
            draggedNode = node;
        }
    }
});

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (mode === 'addEdge' && edgeStartNode) {
        // Redraw graph then draw temporary line
        drawGraph(canvas, ctx);
        ctx.beginPath();
        ctx.moveTo(edgeStartNode.x, edgeStartNode.y);
        ctx.lineTo(x, y);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
    } else if (mode === 'none' && draggedNode) {
        draggedNode.x = x;
        draggedNode.y = y;
        drawGraph(canvas, ctx);
    }
});

canvas.addEventListener('mouseup', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (mode === 'addEdge' && edgeStartNode) {
        const targetNode = findNodeAt(x, y);
        if (targetNode && targetNode.id !== edgeStartNode.id) {
            const weightInput = prompt(`Enter weight for edge ${edgeStartNode.id} -> ${targetNode.id}:`, '1');
            const weight = parseInt(weightInput);
            if (!isNaN(weight)) {
                graphData.addEdge(edgeStartNode.id, targetNode.id, weight);
            }
        }
        edgeStartNode = null;
        drawGraph(canvas, ctx); // clear temp line
    } else if (mode === 'none' && draggedNode) {
        draggedNode = null;
    }
});

// ============================================
// VISUALIZATION LOGIC
// ============================================
const complexities = {
    dijkstra: "O(E log V)",
    bellmanFord: "O(V × E)",
    floydWarshall: "O(V³)"
};

const algorithmNames = {
    dijkstra: "Dijkstra's Algorithm",
    bellmanFord: "Bellman-Ford Algorithm",
    floydWarshall: "Floyd-Warshall Algorithm"
};

document.getElementById('visualizeBtn').addEventListener('click', async () => {
    const algorithm = document.getElementById('algorithmSelect').value;
    const startNode = document.getElementById('startNode').value;
    const endNode = document.getElementById('endNode').value;

    if (!startNode || !endNode) {
        alert('Please select start and end nodes');
        return;
    }

    if (graphData.nodes.length === 0) {
        alert('Please create a graph first');
        return;
    }

    // Update info panel
    document.getElementById('infoAlgorithm').textContent = algorithmNames[algorithm];
    document.getElementById('infoComplexity').textContent = complexities[algorithm];
    document.getElementById('infoStatus').textContent = 'Initializing...';

    // Run algorithm
    let result;
    if (algorithm === 'dijkstra') {
        result = dijkstra(graphData.adjacencyList, startNode, endNode);
    } else if (algorithm === 'bellmanFord') {
        result = bellmanFord(graphData.adjacencyList, startNode, endNode);
    } else if (algorithm === 'floydWarshall') {
        result = floydWarshall(graphData.adjacencyList, startNode, endNode);
    }

    // Animate
    await animate(result.steps, algorithm, startNode, endNode);

    // Display results
    if (result.path.length > 0) {
        document.getElementById('infoDistance').textContent = result.distance;
        document.getElementById('infoPath').textContent = result.path.join(' → ');
        document.getElementById('infoVisited').textContent = result.visited;

        highlightPath(result.path);
    } else {
        document.getElementById('infoDistance').textContent = '∞';
        document.getElementById('infoPath').textContent = 'No path found';
        document.getElementById('infoVisited').textContent = result.visited;
    }

    if (result.hasNegativeCycle) {
        alert('Warning: Negative cycle detected!');
    }
});

function resetInfo() {
    document.getElementById('infoAlgorithm').textContent = '-';
    document.getElementById('infoComplexity').textContent = '-';
    document.getElementById('infoStatus').textContent = 'Ready';
    document.getElementById('infoDistance').textContent = '-';
    document.getElementById('infoPath').textContent = '-';
    document.getElementById('infoVisited').textContent = '-';
    document.getElementById('infoTime').textContent = '-';
}

// ============================================
// SAMPLE GRAPHS & ARRAY INPUT
// ============================================
window.loadSampleGraph = function (type) {
    graphData.clear();
    nodeCounter = 0;

    const positions = (type === 'small') ? [
        { id: 'A', x: 150, y: 200 }, { id: 'B', x: 300, y: 100 },
        { id: 'C', x: 300, y: 300 }, { id: 'D', x: 450, y: 100 },
        { id: 'E', x: 450, y: 300 }
    ] : (type === 'medium') ? [
        { id: 'A', x: 100, y: 200 }, { id: 'B', x: 250, y: 100 },
        { id: 'C', x: 250, y: 300 }, { id: 'D', x: 400, y: 80 },
        { id: 'E', x: 400, y: 200 }, { id: 'F', x: 400, y: 320 },
        { id: 'G', x: 550, y: 150 }, { id: 'H', x: 550, y: 250 }
    ] : [ // negative
        { id: 'A', x: 150, y: 200 }, { id: 'B', x: 300, y: 100 },
        { id: 'C', x: 300, y: 300 }, { id: 'D', x: 450, y: 200 }
    ];

    positions.forEach(p => graphData.addNode(p.id, p.x, p.y));
    nodeCounter = positions.length;

    if (type === 'small') {
        graphData.addEdge('A', 'B', 4); graphData.addEdge('A', 'C', 2);
        graphData.addEdge('B', 'D', 5); graphData.addEdge('C', 'E', 3);
        graphData.addEdge('D', 'E', 1);
    } else if (type === 'medium') {
        graphData.addEdge('A', 'B', 3); graphData.addEdge('A', 'C', 5);
        graphData.addEdge('B', 'D', 2); graphData.addEdge('B', 'E', 4);
        graphData.addEdge('C', 'E', 6); graphData.addEdge('C', 'F', 3);
        graphData.addEdge('D', 'G', 1); graphData.addEdge('E', 'G', 2);
        graphData.addEdge('E', 'H', 3); graphData.addEdge('F', 'H', 4);
    } else if (type === 'negative') {
        graphData.addEdge('A', 'B', 5); graphData.addEdge('A', 'C', 2);
        graphData.addEdge('B', 'D', 3); graphData.addEdge('C', 'B', -4);
        graphData.addEdge('C', 'D', 6);
    }

    drawGraph(canvas, ctx);
    document.getElementById('startNode').value = positions[0].id;
    document.getElementById('endNode').value = positions[positions.length - 1].id;
};

// Make loadSampleGraph globally available for inline onclick attributes
window.loadSampleGraph = window.loadSampleGraph;

// Add handler for array input
// Add handler for array input
document.getElementById('loadArrayBtn').addEventListener('click', () => {
    try {
        const nodeInputStr = document.getElementById('nodeInput').value.trim();
        const edgeInputStr = document.getElementById('edgeInput').value.trim();

        if (!nodeInputStr) throw new Error('Please enter a list of nodes.');

        // Parse Nodes
        let nodes;
        try {
            nodes = JSON.parse(nodeInputStr);
        } catch (e) {
            // Check for simple comma separated values
            if (nodeInputStr.startsWith('[') && nodeInputStr.endsWith(']')) {
                // Maybe malformed JSON?
                // Try to correct [1, 2, 3] -> ["1", "2", "3"] if they were numbers or unquoted
                // This is risky. Let's assume user gives valid JSON or just IDs.
            }
            // Fallback: split by comma
            nodes = nodeInputStr.replace(/[\[\]"]/g, '').split(',').map(s => s.trim().replace(/^['"]|['"]$/g, ''));
        }

        if (!Array.isArray(nodes) || nodes.length === 0) {
            throw new Error('Nodes must be an array (e.g. ["A","B"] or [1,2,3]).');
        }

        // Parse Edges
        let edges = [];
        if (edgeInputStr) {
            // If the user inputs [1,2,3], [2,3,5], we can wrap it in []
            let formattedEdgeStr = edgeInputStr;
            if (!edgeInputStr.trim().startsWith('[')) {
                formattedEdgeStr = `[${edgeInputStr}]`;
            } else {
                // Check if it's a list of lists [[1,2,3],[2,3,4]] (Valid JSON)
                // OR [1,2,3], [2,3,4] (Not valid JSON)
                try {
                    edges = JSON.parse(edgeInputStr);
                } catch (e) {
                    // Try wrapping in []
                    try {
                        edges = JSON.parse(`[${edgeInputStr}]`);
                    } catch (e2) {
                        throw new Error('Invalid edge format. Use JSON format: [[1,2,3], [2,3,5]]');
                    }
                }
            }
            // If edges is not array yet (maybe logic above fell through), ensure it is.
            if (!Array.isArray(edges)) edges = [];
        }

        graphData.clear();

        // Calculate layout
        const uniqueNodes = [...new Set(nodes)];
        nodeCounter = uniqueNodes.length;

        // Circular layout
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radius = Math.min(centerX, centerY) - 50;

        uniqueNodes.forEach((id, i) => {
            const angle = (i / uniqueNodes.length) * 2 * Math.PI - Math.PI / 2;
            const x = centerX + Math.cos(angle) * radius;
            const y = centerY + Math.sin(angle) * radius;
            // Ensure ID is string
            graphData.addNode(String(id), x, y);
        });

        // Add edges
        edges.forEach(e => {
            if (Array.isArray(e) && e.length >= 2) {
                const u = String(e[0]);
                const v = String(e[1]);
                const w = (e.length >= 3) ? parseInt(e[2]) : 1; // Default weight 1
                graphData.addEdge(u, v, w);
            }
        });

        drawGraph(canvas, ctx);

        // Reset mode
        mode = 'none';
        updateModeIndicator();

        alert('Graph loaded successfully!');

    } catch (e) {
        console.error(e);
        alert('Error loading graph: ' + e.message);
    }
});
