# Codebase Dependency Visualizer Tool

This full-stack tool parses a codebase recursively, analyzes file dependencies and imports (Javascript, TypeScript, Python), and outputs a structured force-directed node graph visualization.

The tool consists of:
1. **`parser.js`**: Codebase parser CLI script running in Node.js.
2. **`graph.html`**: A standalone, zero-dependency visualizer dashboard with physics simulations, pan, zoom, search, node inspector, and layer toggles.

---

## 🚀 Getting Started

### 1. Generate Graph Data
Run the parser script on your codebase. By default, it scans the directory you run the command in, but you can pass any directory path as an argument.

```bash
# Scan the current directory
node codebase-visualizer/parser.cjs

# Scan a specific directory
node codebase-visualizer/parser.cjs /path/to/project
```

This will output a `graph_data.json` file in the scanned target directory, detailing all code files, connections, and metadata.

### 2. View the Visualizer
Open the `codebase-visualizer/graph.html` file in your web browser. 

* **Direct Open (`file://` schema)**: If you double-click the file to open it, browser security rules may block local fetch queries. In this case, a glassmorphic overlay will appear. Simply copy the contents of the generated `graph_data.json` file and paste it into the textarea to load the graph.
* **Server Open (`http://` schema)**: If serving the file via a development server (like Vite or Live Server), the visualizer will automatically find and load `graph_data.json` in the background.

---

## 🎨 Features & Controls

* **Interactive Physics Engine**: Nodes automatically align themselves using repulsion and spring forces. You can toggle physics simulation on and off using the controls.
* **Interactive Dragging**: Click and drag individual file nodes to see how they pull and affect connected nodes.
* **Zoom & Pan**: Use the mouse wheel to zoom in/out, and click-drag the canvas background to pan around.
* **Search Bar**: Type any file name or package name. Select from suggestions to automatically focus, center, and zoom in on that node.
* **Node Inspector (Right Sidebar)**: Click any node to open the inspector. It displays the file's path, connection statistics, a list of dependencies it imports, and a list of modules that depend on it (imported by). You can click on any file in these lists to jump directly to it.
* **Module Filter (Left Sidebar)**: Toggle layers (Engine Core, World Area, Input Control, External Library, etc.) to isolate specific layers of your application.
* **Flow Particles**: Light particles flow continuously along connection paths, visualizing active dependency relationships.
