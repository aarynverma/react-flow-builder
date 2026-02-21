# Flow Builder

A visual flow builder for constructing conditional node graphs and exporting them as JSON.
Built with **React 18 + TypeScript + React Flow v12 + Zustand**.

---

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build locally |

---

## How to Use

| Action | How |
|---|---|
| Add a node | Click **+ Add Node** in the toolbar or the canvas button |
| Connect nodes | Drag from a node's **bottom handle** to another's **top handle** |
| Edit a node | Click any node — the sidebar opens |
| Set start node | Click the ⚑ icon on the node, or use the **Set as Start** toggle in the sidebar |
| Delete a node | Click ✕ on the node card, or use the **Delete Node** button in the sidebar |
| Delete an edge | Select the edge on the canvas, then click the ✕ label — or press `Delete` |
| Import JSON | JSON Preview panel → **↑ Import** |
| Copy JSON | JSON Preview panel → **⎘ Copy** |
| Download JSON | JSON Preview panel → **↓ Download** |

---

## Schema Format

```json
{
  "start_node_id": "greeting",
  "nodes": [
    {
      "id": "greeting",
      "description": "Initial greeting step",
      "prompt": "Hello! How can I help you today?",
      "edges": [
        {
          "to_node_id": "collect_info",
          "condition": "user_responds",
          "parameters": { "timeout": "30s" }
        }
      ]
    },
    {
      "id": "collect_info",
      "description": "Collect user information",
      "prompt": "Could you please share your name and issue?",
      "edges": []
    }
  ]
}
```

---

## Project Structure

```
src/
├── components/
│   ├── Canvas/
│   │   ├── FlowCanvas.tsx    — React Flow canvas wrapper + provider
│   │   ├── CustomNode.tsx    — Draggable node with start/error/selected states
│   │   └── CustomEdge.tsx    — Bezier edge with condition label + delete button
│   ├── Sidebar/
│   │   └── NodeSidebar.tsx   — Node editor panel (ID, description, prompt, edges)
│   ├── JsonPreview/
│   │   └── JsonPreview.tsx   — Live JSON output with import / copy / download
│   └── Toolbar/
│       └── Toolbar.tsx       — Top bar with node count and validation status
├── hooks/
│   └── useFlowStore.ts       — Zustand store (single source of truth)
├── types/
│   └── flow.types.ts         — TypeScript interfaces for nodes, edges, schema
├── utils/
│   ├── validation.ts         — Live validation rules (uniqueness, required fields, connectivity)
│   └── schema.ts             — Schema builder utility
├── App.tsx
├── main.tsx
└── index.css
```

---

## Design Decisions

| Area | Choice | Reason |
|---|---|---|
| Flow library | `@xyflow/react` v12 | Most mature React flow library — full TS support, custom nodes/edges, built-in drag & pan |
| State | Zustand | Single store keeps Canvas, Sidebar, and JSON Preview in sync without prop-drilling or a `<Provider>` wrapper |
| Validation | Live on every mutation | Errors appear instantly in the sidebar (inline), on the node (red border), and in the JSON panel |
| Schema source of truth | `flowNodes[]` array | React Flow nodes/edges are derived visual state; the schema is always derived from `flowNodes` |
| Edge labels | `EdgeLabelRenderer` | Enables interactive labels and a delete button directly on the edge |
| ID uniqueness | Enforced on blur | Prevents rename collisions without blocking typing mid-word |
| Import | Full schema reconstruction | Parses JSON and rebuilds both `flowNodes` and the visual RF nodes with an auto-layout grid |
| Edge–store sync | Source/target lookup | When an edge is deleted via keyboard, the store finds its `source→target` pair in `rfEdges` before removal rather than reconstructing IDs, which would never match timestamp-based IDs |

---

## Validations

**Errors (block valid JSON badge):**
- Start node must be designated and must exist
- Node IDs must be unique and non-empty
- Description and prompt fields are required on every node
- Edge target node must be selected and must exist in the graph
- Edge condition text is required

**Warnings:**
- Nodes with no incoming edges (other than the start node) are flagged as disconnected

---

## Deployment

```bash
# Build
npm run build

# Vercel
npx vercel --prod

# Netlify — drag and drop the /dist folder at app.netlify.com/drop
```
