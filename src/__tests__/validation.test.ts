import { describe, it, expect } from 'vitest';
import { validateFlow, isIdUnique } from '../utils/validation';
import { FlowNode } from '../types/flow.types';

const makeNode = (overrides: Partial<FlowNode> = {}): FlowNode => ({
  id: 'node_1',
  description: 'A test node',
  prompt: 'Do something',
  edges: [],
  ...overrides,
});

describe('validateFlow', () => {
  it('returns error when startNodeId is null', () => {
    const errors = validateFlow([makeNode()], null);
    expect(errors.some((e) => e.field === 'start_node_id')).toBe(true);
  });

  it('returns error when startNodeId does not exist in nodes', () => {
    const errors = validateFlow([makeNode()], 'missing_node');
    expect(errors.some((e) => e.message.includes('missing_node'))).toBe(true);
  });

  it('returns no errors for a valid single node', () => {
    const errors = validateFlow([makeNode()], 'node_1');
    expect(errors).toHaveLength(0);
  });

  it('flags empty node ID', () => {
    const errors = validateFlow([makeNode({ id: '' })], '');
    expect(errors.some((e) => e.field === 'id')).toBe(true);
  });

  it('flags empty description', () => {
    const errors = validateFlow([makeNode({ description: '' })], 'node_1');
    expect(errors.some((e) => e.field === 'description')).toBe(true);
  });

  it('flags empty prompt', () => {
    const errors = validateFlow([makeNode({ prompt: '' })], 'node_1');
    expect(errors.some((e) => e.field === 'prompt')).toBe(true);
  });

  it('flags duplicate node IDs', () => {
    const nodes = [makeNode({ id: 'dup' }), makeNode({ id: 'dup' })];
    const errors = validateFlow(nodes, 'dup');
    expect(errors.some((e) => e.field === 'id' && e.message.includes('Duplicate'))).toBe(true);
  });

  it('flags edge with no target', () => {
    const node = makeNode({ edges: [{ to_node_id: '', condition: 'yes' }] });
    const errors = validateFlow([node], 'node_1');
    expect(errors.some((e) => e.field === 'to_node_id')).toBe(true);
  });

  it('flags edge with missing target node', () => {
    const node = makeNode({ edges: [{ to_node_id: 'ghost', condition: 'yes' }] });
    const errors = validateFlow([node], 'node_1');
    expect(errors.some((e) => e.message.includes('ghost'))).toBe(true);
  });

  it('flags edge with empty condition', () => {
    const node2 = makeNode({ id: 'node_2', description: 'b', prompt: 'b' });
    const node1 = makeNode({ edges: [{ to_node_id: 'node_2', condition: '' }] });
    const errors = validateFlow([node1, node2], 'node_1');
    expect(errors.some((e) => e.field === 'condition')).toBe(true);
  });

  it('is valid when two nodes are properly connected', () => {
    const node2 = makeNode({ id: 'node_2', description: 'Node 2', prompt: 'Do step 2' });
    const node1 = makeNode({ edges: [{ to_node_id: 'node_2', condition: 'always' }] });
    const errors = validateFlow([node1, node2], 'node_1');
    expect(errors).toHaveLength(0);
  });

  it('warns about disconnected non-start node', () => {
    const node1 = makeNode({ id: 'node_1', description: 'a', prompt: 'a' });
    const node2 = makeNode({ id: 'node_2', description: 'b', prompt: 'b' });
    const errors = validateFlow([node1, node2], 'node_1');
    expect(errors.some((e) => e.field === 'connectivity' && e.nodeId === 'node_2')).toBe(true);
  });

  it('does not warn about disconnected start node', () => {
    const node = makeNode();
    const errors = validateFlow([node], 'node_1');
    expect(errors.some((e) => e.field === 'connectivity')).toBe(false);
  });
});

describe('isIdUnique', () => {
  const nodes = [makeNode({ id: 'a' }), makeNode({ id: 'b' })];

  it('returns true for a new unique ID', () => {
    expect(isIdUnique('c', nodes)).toBe(true);
  });

  it('returns false for an existing ID', () => {
    expect(isIdUnique('a', nodes)).toBe(false);
  });

  it('returns true when excluding the same node (rename same value)', () => {
    expect(isIdUnique('a', nodes, 'a')).toBe(true);
  });

  it('returns false when another node already has the target ID', () => {
    expect(isIdUnique('b', nodes, 'a')).toBe(false);
  });
});
