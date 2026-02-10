export const graphData = {
    nodes: [],
    edges: [],
    adjacencyList: {},

    addNode(id, x, y) {
        // Prevent duplicate nodes
        if (this.nodes.find(n => n.id === id)) return;
        this.nodes.push({ id, x, y, color: '#3b82f6' });
        this.adjacencyList[id] = [];
        this.updateUI();
    },

    addEdge(from, to, weight) {
        // Prevent duplicate edges (for simplicity in this visualizer)
        const existingEdge = this.edges.find(e => e.from === from && e.to === to);
        if (existingEdge) {
            existingEdge.weight = weight;
            // Update adjacency list
            const neighbors = this.adjacencyList[from];
            const neighbor = neighbors.find(n => n.node === to);
            if (neighbor) neighbor.weight = weight;
        } else {
            this.edges.push({ from, to, weight });
            if (!this.adjacencyList[from]) this.adjacencyList[from] = [];
            this.adjacencyList[from].push({ node: to, weight });
        }
        this.updateUI();
    },

    getNode(id) {
        return this.nodes.find(n => n.id === id);
    },

    clear() {
        this.nodes = [];
        this.edges = [];
        this.adjacencyList = {};
        this.updateUI();
    },

    loadFromEdgeArray(edgeArray) {
        this.clear();
        // edgeArray expected format: [[from, to, weight], ...]
        // We need to determine nodes and positions.
        // For positions, we can arrange them in a circle or grid.

        const nodes = new Set();
        edgeArray.forEach(edge => {
            nodes.add(edge[0]);
            nodes.add(edge[1]);
        });

        const nodeList = Array.from(nodes).sort();
        const centerX = 400; // Middle of typical canvas
        const centerY = 300;
        const radius = 200;
        const angleStep = (2 * Math.PI) / nodeList.length;

        nodeList.forEach((nodeId, index) => {
            const x = centerX + radius * Math.cos(index * angleStep);
            const y = centerY + radius * Math.sin(index * angleStep);
            this.addNode(nodeId, x, y);
        });

        edgeArray.forEach(edge => {
            this.addEdge(edge[0], edge[1], parseInt(edge[2]));
        });
    },

    updateUI() {
        const nodesCount = document.getElementById('graphNodes');
        const edgesCount = document.getElementById('graphEdges');

        if (nodesCount) nodesCount.textContent = this.nodes.length;
        if (edgesCount) edgesCount.textContent = this.edges.length;

        const startSelect = document.getElementById('startNode');
        const endSelect = document.getElementById('endNode');

        if (startSelect && endSelect) {
            const currentStart = startSelect.value;
            const currentEnd = endSelect.value;

            startSelect.innerHTML = '<option value="">-</option>';
            endSelect.innerHTML = '<option value="">-</option>';

            this.nodes.forEach(node => {
                startSelect.innerHTML += `<option value="${node.id}">${node.id}</option>`;
                endSelect.innerHTML += `<option value="${node.id}">${node.id}</option>`;
            });

            startSelect.value = currentStart;
            endSelect.value = currentEnd;
        }
    }
};

export function drawGraph(canvas, ctx) {
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw edges
    graphData.edges.forEach(edge => {
        const fromNode = graphData.getNode(edge.from);
        const toNode = graphData.getNode(edge.to);

        if (!fromNode || !toNode) return;

        ctx.beginPath();
        ctx.moveTo(fromNode.x, fromNode.y);
        ctx.lineTo(toNode.x, toNode.y);
        ctx.strokeStyle = edge.color || '#64748b';
        ctx.lineWidth = edge.width || 2;
        ctx.stroke();

        // Draw weight
        const midX = (fromNode.x + toNode.x) / 2;
        const midY = (fromNode.y + toNode.y) / 2;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(midX - 15, midY - 12, 30, 24);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(edge.weight, midX, midY);

        // Draw arrow
        const angle = Math.atan2(toNode.y - fromNode.y, toNode.x - fromNode.x);
        const arrowX = toNode.x - Math.cos(angle) * 25;
        const arrowY = toNode.y - Math.sin(angle) * 25;

        ctx.beginPath();
        ctx.moveTo(arrowX, arrowY);
        ctx.lineTo(
            arrowX - 10 * Math.cos(angle - Math.PI / 6),
            arrowY - 10 * Math.sin(angle - Math.PI / 6)
        );
        ctx.moveTo(arrowX, arrowY);
        ctx.lineTo(
            arrowX - 10 * Math.cos(angle + Math.PI / 6),
            arrowY - 10 * Math.sin(angle + Math.PI / 6)
        );
        ctx.strokeStyle = edge.color || '#64748b';
        ctx.lineWidth = 2;
        ctx.stroke();
    });

    // Draw nodes
    graphData.nodes.forEach(node => {
        ctx.beginPath();
        ctx.arc(node.x, node.y, 20, 0, Math.PI * 2);
        ctx.fillStyle = node.color;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(node.id, node.x, node.y);
    });
}
