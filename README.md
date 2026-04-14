# City Network Optimizer (Minimum Spanning Tree Demo)

A simple web application to demonstrate **Kruskal's Algorithm** for finding the Minimum Spanning Tree (MST) of a network.

## Features
- Intuitively add/remove cities (nodes) and connections (edges) with costs to form graphs.
- Calculates the Minimum Spanning Tree using Kruskal's algorithm on a Python backend.
- Visually explore the graph structure and edges using `vis.js`. 
- MST edges are explicitly highlighted in thick green with total cost calculated.

## Tech Stack
- **Frontend**: HTML, CSS, Vanilla JavaScript, `vis.js`.
- **Backend**: Python (Flask).

## Complete Setup & Run Instructions

1. **Prerequisites**  
   Ensure you have Python 3.x installed on your machine.

2. **Install Dependencies**  
   Install the required Python package using `pip` from your terminal/command prompt:
   ```bash
   pip install -r requirements.txt
   ```

3. **Run the Application**  
   Start the local Flask development server:
   ```bash
   python app.py
   ```

4. **Open in Browser**  
   Navigate to [http://127.0.0.1:5000/](http://127.0.0.1:5000/) in your web browser.
