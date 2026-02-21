export interface FlowEdge {
  to_node_id: string;
  condition: string;
  parameters?: Record<string, string>;
}

export interface FlowNode {
  id: string;
  description: string;
  prompt: string;
  edges: FlowEdge[];
}

export interface FlowSchema {
  start_node_id: string | null;
  nodes: FlowNode[];
}

export interface ValidationError {
  nodeId?: string;
  edgeIndex?: number;
  field: string;
  message: string;
}

export interface NodeData extends Record<string, unknown> {
  label: string;
  description: string;
  prompt: string;
  isStart: boolean;
  hasError: boolean;
}
