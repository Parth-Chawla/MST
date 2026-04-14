from flask import Flask, request, jsonify, render_template
import heapq

app = Flask(__name__)

class DisjointSet:
    def __init__(self, nodes):
        self.parent = {node: node for node in nodes}
        self.rank = {node: 0 for node in nodes}
        
    def find(self, item):
        if self.parent[item] == item:
            return item
        self.parent[item] = self.find(self.parent[item])
        return self.parent[item]
        
    def union(self, set1, set2):
        root1 = self.find(set1)
        root2 = self.find(set2)
        
        if root1 != root2:
            if self.rank[root1] > self.rank[root2]:
                self.parent[root2] = root1
            elif self.rank[root1] < self.rank[root2]:
                self.parent[root1] = root2
            else:
                self.parent[root2] = root1
                self.rank[root1] += 1
            return True
        return False

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/run-mst', methods=['POST'])
def run_mst():
    data = request.json
    nodes = data.get('nodes', [])
    edges = data.get('edges', [])
    algorithm = data.get('algorithm', 'kruskal')
    start_node = data.get('start', None)
    
    mst = []
    steps = []
    total_cost = 0
    
    if algorithm == 'kruskal':
        # Sort edges based on weight (cost)
        edges.sort(key=lambda x: float(x[2]))
        ds = DisjointSet(nodes)
        
        for edge in edges:
            u, v, weight = edge
            if ds.union(u, v):
                mst.append(edge)
                steps.append({"edge": edge})
                total_cost += float(weight)
                
    elif algorithm == 'prim':
        if not start_node or start_node not in nodes:
            if nodes:
                start_node = nodes[0]
            else:
                return jsonify({"mst": [], "steps": [], "total_cost": 0})
                
        adj = {node: [] for node in nodes}
        for u, v, w in edges:
            adj[u].append((float(w), u, v))
            adj[v].append((float(w), v, u))
            
        visited = set([start_node])
        edges_pq = []
        for w, u, v in adj[start_node]:
            heapq.heappush(edges_pq, (w, u, v))
            
        while edges_pq and len(visited) < len(nodes):
            w, u, v = heapq.heappop(edges_pq)
            if v not in visited:
                visited.add(v)
                edge = [u, v, w]
                # Try to maintain original edge order for consistency if possible, but Prim is directional
                mst.append(edge)
                steps.append({"edge": edge})
                total_cost += w
                
                for next_w, next_u, next_v in adj[v]:
                    if next_v not in visited:
                        heapq.heappush(edges_pq, (next_w, next_u, next_v))
                        
    return jsonify({
        "mst": mst,
        "steps": steps,
        "total_cost": total_cost
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
