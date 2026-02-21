import { FlowNode, ValidationError } from '../types/flow.types';

export function validateFlow(
  nodes: FlowNode[],
  startNodeId: string | null
): ValidationError[] {
  const errors: ValidationError[] = [];
  const seenIds = new Set<string>();
  const nodeIdSet = new Set(nodes.map((n) => n.id));

  if (!startNodeId) {
    errors.push({ field: 'start_node_id', message: 'A start node must be designated.' });
  } else if (!nodeIdSet.has(startNodeId)) {
    errors.push({ field: 'start_node_id', message: `Start node "${startNodeId}" does not exist.` });
  }

  for (const node of nodes) {
    if (seenIds.has(node.id)) {
      errors.push({ nodeId: node.id, field: 'id', message: `Duplicate node ID: "${node.id}"` });
    }
    seenIds.add(node.id);

    if (!node.id.trim()) {
      errors.push({ nodeId: node.id, field: 'id', message: 'Node ID cannot be empty.' });
    }
    if (!node.description.trim()) {
      errors.push({ nodeId: node.id, field: 'description', message: `Node "${node.id}": description is required.` });
    }
    if (!node.prompt.trim()) {
      errors.push({ nodeId: node.id, field: 'prompt', message: `Node "${node.id}": prompt is required.` });
    }

    for (const [idx, edge] of node.edges.entries()) {
      if (!edge.to_node_id) {
        errors.push({
          nodeId: node.id, edgeIndex: idx, field: 'to_node_id',
          message: `Node "${node.id}" edge #${idx + 1}: target node is required.`,
        });
      } else if (!nodeIdSet.has(edge.to_node_id)) {
        errors.push({
          nodeId: node.id, edgeIndex: idx, field: 'to_node_id',
          message: `Node "${node.id}" edge #${idx + 1}: target "${edge.to_node_id}" not found.`,
        });
      }
      if (!edge.condition.trim()) {
        errors.push({
          nodeId: node.id, edgeIndex: idx, field: 'condition',
          message: `Node "${node.id}" edge #${idx + 1}: condition is required.`,
        });
      }
    }
  }

  const allTargetIds = new Set(nodes.flatMap((n) => n.edges.map((e) => e.to_node_id)));
  for (const node of nodes) {
    if (node.id !== startNodeId && !allTargetIds.has(node.id)) {
      errors.push({
        nodeId: node.id, field: 'connectivity',
        message: `Node "${node.id}" is disconnected (no incoming edges).`,
      });
    }
  }

  return errors;
}

export function isIdUnique(id: string, nodes: FlowNode[], excludeId?: string): boolean {
  return !nodes.some((n) => n.id === id && n.id !== excludeId);
}
