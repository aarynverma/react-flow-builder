import { useCallback, useEffect, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  ReactFlowProvider,
  MarkerType,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import CustomNode from './CustomNode';
import CustomEdge from './CustomEdge';
import { useFlowStore } from '../../hooks/useFlowStore';

const nodeTypes = { customNode: CustomNode };
const edgeTypes = { customEdge: CustomEdge };
const defaultEdgeOptions = { type: 'customEdge', markerEnd: { type: MarkerType.ArrowClosed } };

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="canvas-empty" aria-label="Empty canvas">
      <div className="canvas-empty-box">
        <div className="canvas-empty-icon" aria-hidden="true">⬡</div>
        <h2>Start building your flow</h2>
        <p>Add your first node to get started. Connect nodes by dragging from the bottom handle to the top handle of another node.</p>
        <button className="btn-primary" onClick={onAdd} autoFocus>
          + Add First Node
        </button>
      </div>
    </div>
  );
}

function FlowCanvasInner() {
  const {
    rfNodes, rfEdges,
    onNodesChange, onEdgesChange, onConnect,
    addNode, setSelectedNode, flowNodes,
  } = useFlowStore();

  const { fitView, screenToFlowPosition, setViewport } = useReactFlow();
  const prevNodeCount = useRef(flowNodes.length);

  // When the first node is added to an empty canvas, reset viewport and fit to it
  useEffect(() => {
    const was = prevNodeCount.current;
    const now = flowNodes.length;
    prevNodeCount.current = now;

    if (was === 0 && now === 1) {
      // Reset viewport to clean state first, then fit
      setViewport({ x: 0, y: 0, zoom: 1 }, { duration: 0 });
      setTimeout(() => fitView({ padding: 0.4, duration: 300 }), 50);
    }
  }, [flowNodes.length, fitView, setViewport]);

  // Add a node at the current viewport centre so it's always visible and draggable
  const handleAddNode = useCallback(() => {
    const canvasEl = document.querySelector('.canvas-wrapper') as HTMLElement | null;
    const rect = canvasEl?.getBoundingClientRect();
    const screenX = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const screenY = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
    // Convert screen coordinates to flow coordinates accounting for current zoom/pan
    const flowPos = screenToFlowPosition({ x: screenX, y: screenY });
    // Spread nodes slightly so they don't stack on top of each other
    const offset = (flowNodes.length % 6) * 40;
    addNode({ x: flowPos.x - 80 + offset, y: flowPos.y - 30 + offset });
  }, [addNode, flowNodes.length, screenToFlowPosition]);

  // Listen for toolbar 'flow:addNode' event so the header button also uses viewport center
  useEffect(() => {
    const handler = () => handleAddNode();
    window.addEventListener('flow:addNode', handler);
    return () => window.removeEventListener('flow:addNode', handler);
  }, [handleAddNode]);

  const onPaneClick = useCallback(() => setSelectedNode(null), [setSelectedNode]);
  const onNodeClick = useCallback((_: React.MouseEvent, node: { id: string }) => {
    setSelectedNode(node.id);
    // Blur any sidebar inputs so the canvas captures keyboard events (e.g. Delete key)
    (document.activeElement as HTMLElement)?.blur();
  }, [setSelectedNode]);

  return (
    <div className="canvas-wrapper" tabIndex={0} aria-label="Flow canvas">
      {flowNodes.length === 0 && <EmptyState onAdd={handleAddNode} />}

      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onPaneClick={onPaneClick}
        onNodeClick={onNodeClick}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        fitView
        deleteKeyCode="Delete"
        multiSelectionKeyCode="Shift"
        attributionPosition="bottom-right"
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#334155" />
        <Controls aria-label="Canvas controls" />
        <MiniMap
          nodeColor={(node) => {
            if ((node.data as { isStart?: boolean }).isStart) return '#6366f1';
            if ((node.data as { hasError?: boolean }).hasError) return '#ef4444';
            return '#475569';
          }}
          style={{ background: '#1e293b' }}
          aria-label="Canvas minimap"
        />

        <svg style={{ position: 'absolute', width: 0, height: 0 }} aria-hidden="true">
          <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#94a3b8" />
            </marker>
          </defs>
        </svg>
      </ReactFlow>

      {flowNodes.length > 0 && (
        <button
          className="add-node-btn"
          onClick={handleAddNode}
          aria-label="Add a new node to the canvas"
          title="Add Node"
        >
          + Add Node
        </button>
      )}
    </div>
  );
}

export default function FlowCanvas() {
  return (
    <ReactFlowProvider>
      <FlowCanvasInner />
    </ReactFlowProvider>
  );
}
