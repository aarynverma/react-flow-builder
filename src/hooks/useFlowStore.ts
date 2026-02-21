import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Node,
  Edge,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  NodeChange,
  EdgeChange,
  Connection,
} from '@xyflow/react';
import { nanoid } from 'nanoid';
import { FlowNode, FlowEdge, NodeData, ValidationError } from '../types/flow.types';
import { validateFlow } from '../utils/validation';

interface FlowStore {
  rfNodes: Node<NodeData>[];
  rfEdges: Edge[];
  flowNodes: FlowNode[];
  startNodeId: string | null;
  selectedNodeId: string | null;
  validationErrors: ValidationError[];

  onNodesChange: (changes: NodeChange<Node<NodeData>>[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;

  addNode: (position?: { x: number; y: number }) => void;
  deleteNode: (id: string) => void;
  clearAll: () => void;
  setSelectedNode: (id: string | null) => void;
  setStartNode: (id: string) => void;

  updateNodeId: (oldId: string, newId: string) => void;
  updateNodeDescription: (id: string, description: string) => void;
  updateNodePrompt: (id: string, prompt: string) => void;

  addFlowEdge: (nodeId: string, edge: FlowEdge) => void;
  updateFlowEdge: (nodeId: string, index: number, edge: FlowEdge) => void;
  removeFlowEdge: (nodeId: string, index: number) => void;

  importSchema: (json: string) => { success: boolean; error?: string };
  getSchema: () => object;
  validate: () => void;
}

const DEFAULT_POSITION = { x: 200, y: 200 };

function makeRFNode(fn: FlowNode, position = DEFAULT_POSITION, isStart = false): Node<NodeData> {
  return {
    id: fn.id,
    type: 'customNode',
    position,
    data: {
      label: fn.id,
      description: fn.description,
      prompt: fn.prompt,
      isStart,
      hasError: false,
    },
  };
}

function makeRFEdge(sourceId: string, edge: FlowEdge): Edge {
  return {
    id: `${sourceId}->${edge.to_node_id}-${Date.now()}`,
    source: sourceId,
    target: edge.to_node_id,
    type: 'customEdge',
    label: edge.condition,
    data: { condition: edge.condition },
  };
}

const EMPTY_STATE = {
  rfNodes: [] as Node<NodeData>[],
  rfEdges: [] as Edge[],
  flowNodes: [] as FlowNode[],
  startNodeId: null,
  selectedNodeId: null,
  validationErrors: [] as ValidationError[],
};

export const useFlowStore = create<FlowStore>()(
  persist(
    (set, get) => ({
      ...EMPTY_STATE,

      onNodesChange: (changes) => {
        // Always apply all changes (position/drag, select, dimension, etc) first
        set((state) => ({ rfNodes: applyNodeChanges(changes, state.rfNodes) }));

        // Then handle removes separately so drag is never blocked
        const removedIds = changes
          .filter((c) => c.type === 'remove')
          .map((c) => (c as { id: string }).id);
        removedIds.forEach((id) => get().deleteNode(id));
      },


      onEdgesChange: (changes) => {
        set((state) => {
          const newRfEdges = applyEdgeChanges(changes, state.rfEdges);

          const removedIds = new Set(
            changes.filter((c) => c.type === 'remove').map((c) => (c as { id: string }).id)
          );
          if (removedIds.size === 0) return { rfEdges: newRfEdges };

          const removedPairs = state.rfEdges
            .filter((e) => removedIds.has(e.id))
            .map((e) => ({ source: e.source, target: e.target }));

          const newFlowNodes = state.flowNodes.map((fn) => ({
            ...fn,
            edges: fn.edges.filter(
              (edge) => !removedPairs.some((p) => p.source === fn.id && p.target === edge.to_node_id)
            ),
          }));

          return { rfEdges: newRfEdges, flowNodes: newFlowNodes };
        });
        get().validate();
      },

      onConnect: (connection) => {
        const { source, target } = connection;
        if (!source || !target) return;

        set((state) => {
          const flowEdge: FlowEdge = { to_node_id: target, condition: 'condition' };
          const newRfEdge: Edge = {
            ...makeRFEdge(source, flowEdge),
            id: `${source}->${target}-${Date.now()}`,
          };
          const newFlowNodes = state.flowNodes.map((fn) =>
            fn.id === source ? { ...fn, edges: [...fn.edges, flowEdge] } : fn
          );
          return {
            rfEdges: addEdge(newRfEdge, state.rfEdges),
            flowNodes: newFlowNodes,
          };
        });
        get().validate();
      },

      addNode: (position = { x: 150 + Math.random() * 300, y: 100 + Math.random() * 200 }) => {
        const id = `node_${nanoid(6)}`;
        const flowNode: FlowNode = { id, description: '', prompt: '', edges: [] };

        set((state) => {
          const isFirst = state.flowNodes.length === 0;
          return {
            flowNodes: [...state.flowNodes, flowNode],
            rfNodes: [...state.rfNodes, makeRFNode(flowNode, position, isFirst)],
            startNodeId: isFirst ? id : state.startNodeId,
          };
        });
        get().validate();
      },

      deleteNode: (id) => {
        set((state) => {
          const newFlowNodes = state.flowNodes
            .filter((fn) => fn.id !== id)
            .map((fn) => ({ ...fn, edges: fn.edges.filter((e) => e.to_node_id !== id) }));
          const newRfNodes = state.rfNodes.filter((n) => n.id !== id);
          const newRfEdges = state.rfEdges.filter((e) => e.source !== id && e.target !== id);
          const newStart =
            state.startNodeId === id ? (newFlowNodes[0]?.id ?? null) : state.startNodeId;

          return {
            flowNodes: newFlowNodes,
            rfNodes: newRfNodes.map((n) => ({
              ...n,
              data: { ...n.data, isStart: n.id === newStart },
            })),
            rfEdges: newRfEdges,
            startNodeId: newStart,
            selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
          };
        });
        get().validate();
      },

      clearAll: () => {
        set({ ...EMPTY_STATE });
      },

      setSelectedNode: (id) => set({ selectedNodeId: id }),

      setStartNode: (id) => {
        set((state) => ({
          startNodeId: id,
          rfNodes: state.rfNodes.map((n) => ({
            ...n,
            data: { ...n.data, isStart: n.id === id },
          })),
        }));
        get().validate();
      },

      updateNodeId: (oldId, newId) => {
        set((state) => {
          const newFlowNodes = state.flowNodes.map((fn) => {
            if (fn.id === oldId) return { ...fn, id: newId };
            return {
              ...fn,
              edges: fn.edges.map((e) =>
                e.to_node_id === oldId ? { ...e, to_node_id: newId } : e
              ),
            };
          });
          const newRfNodes = state.rfNodes.map((n) =>
            n.id === oldId ? { ...n, id: newId, data: { ...n.data, label: newId } } : n
          );
          const newRfEdges = state.rfEdges.map((e) => ({
            ...e,
            source: e.source === oldId ? newId : e.source,
            target: e.target === oldId ? newId : e.target,
          }));
          return {
            flowNodes: newFlowNodes,
            rfNodes: newRfNodes,
            rfEdges: newRfEdges,
            startNodeId: state.startNodeId === oldId ? newId : state.startNodeId,
            selectedNodeId: state.selectedNodeId === oldId ? newId : state.selectedNodeId,
          };
        });
        get().validate();
      },

      updateNodeDescription: (id, description) => {
        set((state) => ({
          flowNodes: state.flowNodes.map((fn) => (fn.id === id ? { ...fn, description } : fn)),
          rfNodes: state.rfNodes.map((n) =>
            n.id === id ? { ...n, data: { ...n.data, description } } : n
          ),
        }));
        get().validate();
      },

      updateNodePrompt: (id, prompt) => {
        set((state) => ({
          flowNodes: state.flowNodes.map((fn) => (fn.id === id ? { ...fn, prompt } : fn)),
          rfNodes: state.rfNodes.map((n) =>
            n.id === id ? { ...n, data: { ...n.data, prompt } } : n
          ),
        }));
        get().validate();
      },

      addFlowEdge: (nodeId, edge) => {
        set((state) => {
          const newFlowNodes = state.flowNodes.map((fn) =>
            fn.id === nodeId ? { ...fn, edges: [...fn.edges, edge] } : fn
          );
          const newRfEdges = edge.to_node_id
            ? [...state.rfEdges, makeRFEdge(nodeId, edge)]
            : state.rfEdges;
          return { flowNodes: newFlowNodes, rfEdges: newRfEdges };
        });
        get().validate();
      },

      updateFlowEdge: (nodeId, index, edge) => {
        set((state) => {
          const original = state.flowNodes.find((n) => n.id === nodeId)?.edges[index];
          const originalTarget = original?.to_node_id ?? '';

          const newFlowNodes = state.flowNodes.map((fn) => {
            if (fn.id !== nodeId) return fn;
            const updated = [...fn.edges];
            updated[index] = edge;
            return { ...fn, edges: updated };
          });

          let newRfEdges: Edge[];
          if (!originalTarget && edge.to_node_id) {
            newRfEdges = [...state.rfEdges, makeRFEdge(nodeId, edge)];
          } else if (originalTarget) {
            const rfIdx = state.rfEdges.findIndex(
              (e) => e.source === nodeId && e.target === originalTarget
            );
            newRfEdges = state.rfEdges.map((e, i) =>
              i === rfIdx
                ? { ...e, target: edge.to_node_id, label: edge.condition, data: { condition: edge.condition } }
                : e
            );
          } else {
            newRfEdges = state.rfEdges;
          }

          return { flowNodes: newFlowNodes, rfEdges: newRfEdges };
        });
        get().validate();
      },

      removeFlowEdge: (nodeId, index) => {
        set((state) => {
          const targetNodeId =
            state.flowNodes.find((n) => n.id === nodeId)?.edges[index]?.to_node_id;

          const newFlowNodes = state.flowNodes.map((fn) => {
            if (fn.id !== nodeId) return fn;
            return { ...fn, edges: fn.edges.filter((_, i) => i !== index) };
          });
          const newRfEdges = targetNodeId
            ? state.rfEdges.filter((e) => !(e.source === nodeId && e.target === targetNodeId))
            : state.rfEdges;

          return { flowNodes: newFlowNodes, rfEdges: newRfEdges };
        });
        get().validate();
      },

      importSchema: (json) => {
        try {
          const schema = JSON.parse(json) as { nodes?: unknown; start_node_id?: unknown };

          if (!schema.nodes || !Array.isArray(schema.nodes)) {
            return { success: false, error: 'Invalid schema: missing "nodes" array.' };
          }

          const isValidNode = (n: unknown): n is FlowNode =>
            typeof n === 'object' && n !== null &&
            typeof (n as FlowNode).id === 'string' &&
            typeof (n as FlowNode).description === 'string' &&
            typeof (n as FlowNode).prompt === 'string' &&
            Array.isArray((n as FlowNode).edges);

          if (!schema.nodes.every(isValidNode)) {
            return {
              success: false,
              error: 'Invalid schema: one or more nodes have missing or invalid fields.',
            };
          }

          const flowNodes: FlowNode[] = schema.nodes;
          const startNodeId: string | null =
            typeof schema.start_node_id === 'string' ? schema.start_node_id : null;

          const rfNodes: Node<NodeData>[] = flowNodes.map((fn, i) =>
            makeRFNode(
              fn,
              { x: 150 + (i % 3) * 250, y: 100 + Math.floor(i / 3) * 180 },
              fn.id === startNodeId
            )
          );

          const rfEdges: Edge[] = flowNodes.flatMap((fn) =>
            fn.edges.map((edge, idx) => ({
              id: `${fn.id}->${edge.to_node_id}-${idx}`,
              source: fn.id,
              target: edge.to_node_id,
              type: 'customEdge',
              label: edge.condition,
              data: { condition: edge.condition },
            }))
          );

          set({ flowNodes, rfNodes, rfEdges, startNodeId, selectedNodeId: null });
          get().validate();
          return { success: true };
        } catch {
          return { success: false, error: 'Invalid JSON format.' };
        }
      },

      getSchema: () => {
        const { flowNodes, startNodeId } = get();
        return { start_node_id: startNodeId, nodes: flowNodes };
      },

      validate: () => {
        const { flowNodes, startNodeId } = get();
        const errors = validateFlow(flowNodes, startNodeId);
        const errorNodeIds = new Set(errors.map((e) => e.nodeId).filter(Boolean) as string[]);
        set((state) => ({
          validationErrors: errors,
          rfNodes: state.rfNodes.map((n) => ({
            ...n,
            data: { ...n.data, hasError: errorNodeIds.has(n.id) },
          })),
        }));
      },
    }),
    {
      name: 'flow-builder',
      version: 1,
      partialize: (state) => ({
        flowNodes: state.flowNodes,
        rfNodes: state.rfNodes,
        rfEdges: state.rfEdges,
        startNodeId: state.startNodeId,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) state.validate();
      },
      merge: (persistedState: any, currentState) => ({
        ...currentState,
        ...persistedState,
      }),
    }
  )
);
