document.addEventListener("DOMContentLoaded", () => {
    const edgeForm = document.getElementById("edge-form");
    const city1Input = document.getElementById("city1");
    const city2Input = document.getElementById("city2");
    const costInput = document.getElementById("cost");
    const edgesBody = document.getElementById("edges-body");
    const clearBtn = document.getElementById("clear-btn");
    const runBtn = document.getElementById("run-btn");
    const resultsSection = document.getElementById("results-section");
    const totalCostSpan = document.getElementById("total-cost");
    const mstList = document.getElementById("mst-list");
    const networkContainer = document.getElementById("network-graph");
    
    const algorithmSelect = document.getElementById("algorithm-select");
    const startNodeGroup = document.getElementById("start-node-group");
    const startNodeInput = document.getElementById("start-node");
    const algoInfo = document.getElementById("algo-complexity");
    const stepIndicator = document.getElementById("step-indicator");
    const originalCostSpan = document.getElementById("original-cost");
    const savingsSpan = document.getElementById("savings");
    const edgeCountSpan = document.getElementById("edge-count");
    const inputError = document.getElementById("input-error");
    const resetBtn = document.getElementById("reset-btn");

    const zoomInBtn = document.getElementById("zoom-in-btn");
    const zoomOutBtn = document.getElementById("zoom-out-btn");

    let edges = [];
    let network = null;
    let mstResult = null;
    let nodesData = new vis.DataSet();
    let edgesData = new vis.DataSet();
    let isAnimating = false;

    // Demo Data
    const demoEdges = [
        ["A", "B", 4],
        ["A", "C", 2],
        ["B", "C", 1],
        ["B", "D", 5],
        ["C", "D", 8],
        ["D", "E", 2]
    ];

    function saveEdges() {
        localStorage.setItem("mst_edges", JSON.stringify(edges));
    }

    function init() {
        const savedEdges = localStorage.getItem("mst_edges");
        if (savedEdges && savedEdges !== "[]") {
            try {
                const parsedEdges = JSON.parse(savedEdges);
                parsedEdges.forEach(e => addEdge(e[0], e[1], e[2], true));
            } catch (err) {
                demoEdges.forEach(e => addEdge(e[0], e[1], e[2], true));
            }
        } else {
            demoEdges.forEach(e => addEdge(e[0], e[1], e[2], true));
        }
        renderTable();
        drawGraph();
    }

    algorithmSelect.addEventListener("change", (e) => {
        if (e.target.value === "prim") {
            startNodeGroup.style.display = "flex";
            algoInfo.textContent = "O(E log V)";
        } else {
            startNodeGroup.style.display = "none";
            algoInfo.textContent = "O(E log E)";
        }
    });

    function addEdge(c1, c2, cost, skipRender = false) {
        c1 = c1.trim();
        c2 = c2.trim();
        cost = parseFloat(cost);
        
        inputError.style.display = "none";
        inputError.textContent = "";

        if (!c1 || !c2 || isNaN(cost)) {
            if(!skipRender) {
                inputError.textContent = "Please fill out all fields with valid data.";
                inputError.style.display = "block";
            }
            return;
        }
        
        // Prevent strictly duplicate edges
        const exists = edges.some(e => 
            (e[0] === c1 && e[1] === c2) || (e[0] === c2 && e[1] === c1)
        );
        
        if (exists) {
            if(!skipRender) {
                inputError.textContent = "Edge between these cities already exists.";
                inputError.style.display = "block";
            }
            return;
        }

        edges.push([c1, c2, cost]);
        saveEdges();
        
        if (!skipRender) {
            renderTable();
            mstResult = null; 
            resultsSection.style.display = "none";
            drawGraph();
        }
    }

    function renderTable() {
        edgesBody.innerHTML = "";
        edgeCountSpan.textContent = edges.length;
        edges.forEach((edge, index) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${edge[0]}</td>
                <td>${edge[1]}</td>
                <td>${edge[2]}</td>
                <td style="text-align: center;"><button class="delete-btn" data-index="${index}">❌</button></td>
            `;
            edgesBody.appendChild(tr);
        });

        document.querySelectorAll(".delete-btn").forEach(btn => {
            btn.addEventListener("click", function() {
                if (isAnimating) return; // Prevent edits during animation
                const idx = parseInt(this.getAttribute("data-index"));
                edges.splice(idx, 1);
                saveEdges();
                mstResult = null;
                resultsSection.style.display = "none";
                renderTable();
                drawGraph();
            });
        });
    }

    edgeForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (isAnimating) return;
        addEdge(city1Input.value, city2Input.value, costInput.value);
        city1Input.value = "";
        city2Input.value = "";
        costInput.value = "";
        city1Input.focus();
    });

    clearBtn.addEventListener("click", () => {
        if (isAnimating) return;
        edges = [];
        saveEdges();
        mstResult = null;
        stepIndicator.style.display = "none";
        resultsSection.style.display = "none";
        renderTable();
        drawGraph();
    });

    if(resetBtn) resetBtn.addEventListener("click", () => {
        if (isAnimating) return;
        mstResult = null;
        stepIndicator.style.display = "none";
        resultsSection.style.display = "none";
        drawGraph(); // Just resets edges to normal rendering bounds since mstResult=null
    });

    runBtn.addEventListener("click", async () => {
        if (isAnimating) return;
        if (edges.length === 0) {
            alert("Please add some edges first.");
            return;
        }

        const nodesSet = new Set();
        edges.forEach(e => {
            nodesSet.add(e[0]);
            nodesSet.add(e[1]);
        });
        const nodes = Array.from(nodesSet);
        
        const algorithm = algorithmSelect.value;
        const start = startNodeInput.value.trim();
        
        if (algorithm === "prim" && !start) {
            alert("Please enter a starting city for Prim's Algorithm.");
            return;
        }
        if (algorithm === "prim" && !nodesSet.has(start)) {
            alert("Starting city must exist in the network.");
            return;
        }

        try {
            const response = await fetch('/run-mst', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ nodes, edges, algorithm, start })
            });

            if (!response.ok) throw new Error("Network response error");

            mstResult = await response.json();
            
            // Re-render base graph first
            drawGraph();
            // Start animation
            animateSteps(mstResult.steps);
        } catch (error) {
            console.error("Error generating MST:", error);
            alert("Failed to compute MST.");
        }
    });

    function displayResults() {
        if (!mstResult) return;

        let totalOriginalCost = edges.reduce((acc, curr) => acc + curr[2], 0);

        originalCostSpan.textContent = totalOriginalCost;
        totalCostSpan.textContent = mstResult.total_cost;
        savingsSpan.textContent = totalOriginalCost - mstResult.total_cost;

        mstList.innerHTML = "";
        mstResult.mst.forEach(edge => {
            const li = document.createElement("li");
            li.textContent = `${edge[0]} - ${edge[1]} (Cost: ${edge[2]})`;
            mstList.appendChild(li);
        });

        resultsSection.style.display = "block";
    }

    async function animateSteps(steps) {
        if (!steps || steps.length === 0) {
            displayResults();
            return;
        }
        
        isAnimating = true;
        runBtn.disabled = true;
        runBtn.textContent = "Running...";
        
        let mstEdgesSet = new Set();
        
        const sleep = ms => new Promise(r => setTimeout(r, ms));

        stepIndicator.style.display = "block";

        for (let i = 0; i < steps.length; i++) {
            const stepEdge = steps[i].edge;
            const edgeId1 = `${stepEdge[0]}-${stepEdge[1]}-${stepEdge[2]}`;
            const edgeId2 = `${stepEdge[1]}-${stepEdge[0]}-${stepEdge[2]}`;
            
            mstEdgesSet.add(edgeId1);
            mstEdgesSet.add(edgeId2);
            
            stepIndicator.textContent = `Step ${i+1}: ${stepEdge[0]} → ${stepEdge[1]} (Cost: ${stepEdge[2]})`;

            // Find edge in dataset
            let targetEdge = null;
            edgesData.forEach(e => {
                if ((e.from === stepEdge[0] && e.to === stepEdge[1] && e.label === String(stepEdge[2])) ||
                    (e.from === stepEdge[1] && e.to === stepEdge[0] && e.label === String(stepEdge[2]))) {
                    targetEdge = e;
                }
            });
            
            if (targetEdge) {
                // Flash Orange while processing, making it thick
                edgesData.update({
                    id: targetEdge.id,
                    color: { color: '#ff9800', highlight: '#e68a00' },
                    width: 5,
                    font: { color: '#ff9800', size: 16 }
                });

                await sleep(800);

                // Then turn MST bright green with glow
                edgesData.update({
                    id: targetEdge.id,
                    color: { color: '#2add4d', highlight: '#2add4d' },
                    width: 4,
                    font: { color: '#2add4d', size: 14 },
                    shadow: { enabled: true, color: 'rgba(42, 221, 77, 0.7)', size: 15, x: 0, y: 0 }
                });
            } else {
                await sleep(800);
            }
        }

        stepIndicator.textContent = "Completed MST Generation";

        // Fade out non-MST edges
        edgesData.forEach(e => {
            if (!mstEdgesSet.has(`${e.from}-${e.to}-${e.label}`) && 
                !mstEdgesSet.has(`${e.to}-${e.from}-${e.label}`)) {
                edgesData.update({
                    id: e.id,
                    color: { color: '#e8e8e8' }, // faded gray
                    width: 1,
                    font: { color: '#bbb' }
                });
            }
        });
        
        isAnimating = false;
        runBtn.disabled = false;
        runBtn.textContent = "Run Algorithm";
        displayResults();
    }

    function drawGraph() {
        const nodesSet = new Set();
        edges.forEach(e => {
            nodesSet.add(e[0]);
            nodesSet.add(e[1]);
        });

        const currentNodes = Array.from(nodesSet);
        const existingNodeIds = nodesData.getIds();

        // Add new nodes
        currentNodes.forEach(id => {
            if (!existingNodeIds.includes(id)) {
                nodesData.add({ id, label: id });
            }
        });

        // Remove deleted nodes
        existingNodeIds.forEach(id => {
            if (!currentNodes.includes(id)) {
                nodesData.remove(id);
            }
        });
        
        // Update edges
        const newEdgesData = edges.map((e, index) => {
            return {
                id: `e-${index}`,
                from: e[0],
                to: e[1],
                label: String(e[2]),
                font: { align: 'horizontal', size: 14, color: '#888' },
                color: { color: '#888', highlight: '#666' }, // default gray
                width: 1
            };
        });

        edgesData.clear();
        edgesData.add(newEdgesData);

        // Intialize network only ONCE to prevent reshuffling
        if (!network) {
            const data = {
                nodes: nodesData,
                edges: edgesData
            };

            const options = {
                nodes: {
                    shape: 'dot',
                    size: 20,
                    font: { size: 16, color: '#f3f4f6' },
                    color: {
                        background: '#1f2937',
                        border: '#3b82f6',
                        highlight: { background: '#3b82f6', border: '#8b5cf6' }
                    },
                    borderWidth: 2,
                    shadow: {
                        enabled: true,
                        color: 'rgba(59, 130, 246, 0.5)', /* Blue neon glow */
                        size: 20,
                        x: 0,
                        y: 0
                    }
                },
                edges: {
                    smooth: {
                        enabled: true,
                        type: 'continuous'
                    }
                },
                interaction: {
                    dragView: false, // Prevents moving the entire graph around
                    zoomView: false  // Disable scroll wheel zoom
                },
                physics: {
                    enabled: true,
                    barnesHut: {
                        springLength: 150
                    },
                    stabilization: {
                        iterations: 200 // stabilize before turning off physics
                    }
                }
            };

            network = new vis.Network(networkContainer, data, options);

            // Turn off physics once initial layout is done to stop jiggling
            network.on("stabilizationIterationsDone", function () {
                network.setOptions({ physics: false });
            });

            // Limit zoom functionality
            network.on("zoom", function() {
                let currentScale = network.getScale();
                if (currentScale < 0.3) {
                    network.moveTo({ scale: 0.3 });
                } else if (currentScale > 2.0) {
                    network.moveTo({ scale: 2.0 });
                }
            });
        }
    }

    zoomInBtn.addEventListener("click", () => {
        if (!network) return;
        let scale = network.getScale() * 1.1; // +10%
        if (scale > 2.0) scale = 2.0;
        network.moveTo({ scale: scale });
    });

    zoomOutBtn.addEventListener("click", () => {
        if (!network) return;
        let scale = network.getScale() * 0.9; // -10%
        if (scale < 0.3) scale = 0.3;
        network.moveTo({ scale: scale });
    });

    init();
});
