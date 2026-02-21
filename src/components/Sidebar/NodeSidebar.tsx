import { useState, useEffect, useCallback } from 'react';
import { useFlowStore } from '../../hooks/useFlowStore';
import { FlowEdge, ValidationError } from '../../types/flow.types';
import { isIdUnique } from '../../utils/validation';

interface EdgeCardProps {
  edge: FlowEdge;
  index: number;
  otherNodeIds: string[];
  errors: ValidationError[];
  onUpdate: (index: number, edge: FlowEdge) => void;
  onRemove: (index: number) => void;
}

function EdgeCard({ edge, index, otherNodeIds, errors, onUpdate, onRemove }: EdgeCardProps) {
  const hasErrors = errors.length > 0;

  const handleParamKeyChange = (oldKey: string, newKey: string) => {
    const params = { ...(edge.parameters ?? {}) };
    const val = params[oldKey];
    delete params[oldKey];
    params[newKey] = val;
    onUpdate(index, { ...edge, parameters: params });
  };

  const handleParamValChange = (key: string, val: string) => {
    onUpdate(index, { ...edge, parameters: { ...(edge.parameters ?? {}), [key]: val } });
  };

  const handleParamRemove = (key: string) => {
    const params = { ...(edge.parameters ?? {}) };
    delete params[key];
    onUpdate(index, { ...edge, parameters: params });
  };

  const handleAddParam = () => {
    onUpdate(index, { ...edge, parameters: { ...(edge.parameters ?? {}), '': '' } });
  };

  const edgeId = `edge-${index}`;

  return (
    <div
      className={`edge-card ${hasErrors ? 'edge-card-error' : ''}`}
      role="group"
      aria-label={`Edge ${index + 1}`}
    >
      <div className="edge-card-header">
        <span>Edge #{index + 1}</span>
        <button
          className="btn-icon btn-delete"
          onClick={() => onRemove(index)}
          aria-label={`Remove edge ${index + 1}`}
          title="Remove edge"
        >
          ✕
        </button>
      </div>

      {errors.map((e, i) => (
        <div key={i} className="error-item" role="alert">⚠ {e.message}</div>
      ))}

      <div className="field-group">
        <label htmlFor={`${edgeId}-target`}>Target Node</label>
        <select
          id={`${edgeId}-target`}
          className={`field-input ${!edge.to_node_id ? 'field-error' : ''}`}
          value={edge.to_node_id}
          onChange={(e) => onUpdate(index, { ...edge, to_node_id: e.target.value })}
          aria-invalid={!edge.to_node_id}
          aria-describedby={!edge.to_node_id ? `${edgeId}-target-err` : undefined}
        >
          <option value="">— Select target —</option>
          {otherNodeIds.map((id) => (
            <option key={id} value={id}>{id}</option>
          ))}
        </select>
        {!edge.to_node_id && (
          <span id={`${edgeId}-target-err`} className="inline-error">Target node is required</span>
        )}
      </div>

      <div className="field-group">
        <label htmlFor={`${edgeId}-condition`}>Condition</label>
        <input
          id={`${edgeId}-condition`}
          className={`field-input ${!edge.condition ? 'field-error' : ''}`}
          value={edge.condition}
          onChange={(e) => onUpdate(index, { ...edge, condition: e.target.value })}
          placeholder="e.g. user_intent == 'yes'"
          aria-invalid={!edge.condition}
          aria-describedby={!edge.condition ? `${edgeId}-condition-err` : undefined}
        />
        {!edge.condition && (
          <span id={`${edgeId}-condition-err`} className="inline-error">Condition is required</span>
        )}
      </div>

      <div className="field-group">
        <label>Parameters <span className="label-hint">(optional)</span></label>
        {Object.entries(edge.parameters ?? {}).map(([k, v], pi) => (
          <div key={pi} className="param-row">
            <input
              className="field-input param-key"
              value={k}
              placeholder="key"
              aria-label={`Parameter key ${pi + 1}`}
              onChange={(e) => handleParamKeyChange(k, e.target.value)}
            />
            <input
              className="field-input param-val"
              value={v}
              placeholder="value"
              aria-label={`Parameter value ${pi + 1}`}
              onChange={(e) => handleParamValChange(k, e.target.value)}
            />
            <button
              className="btn-icon btn-delete"
              onClick={() => handleParamRemove(k)}
              aria-label={`Remove parameter "${k}"`}
              title="Remove parameter"
            >
              ✕
            </button>
          </div>
        ))}
        <button className="btn-sm" onClick={handleAddParam}>+ Add Param</button>
      </div>
    </div>
  );
}

export default function NodeSidebar() {
  const {
    selectedNodeId, flowNodes, startNodeId,
    updateNodeId, updateNodeDescription, updateNodePrompt,
    addFlowEdge, updateFlowEdge, removeFlowEdge,
    setStartNode, deleteNode, validationErrors,
  } = useFlowStore();

  const node = flowNodes.find((n) => n.id === selectedNodeId);

  const [editingId, setEditingId] = useState('');
  const [idError, setIdError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    if (node) setEditingId(node.id);
    setIdError('');
    setConfirmingDelete(false);
  }, [node?.id]);

  // Must be declared before the early return to satisfy the Rules of Hooks
  const handleDeleteNode = useCallback(() => {
    if (selectedNodeId) deleteNode(selectedNodeId);
  }, [deleteNode, selectedNodeId]);

  if (!node) {
    return (
      <aside className="sidebar sidebar-empty" aria-label="Node editor panel">
        <div className="sidebar-placeholder">
          <span className="placeholder-icon" aria-hidden="true">☰</span>
          <p>Click a node to edit it</p>
          <p className="hint">Or click <strong>+ Add Node</strong> to get started</p>
        </div>
      </aside>
    );
  }

  const nodeErrors = validationErrors.filter((e) => e.nodeId === node.id && e.edgeIndex === undefined);
  const otherNodeIds = flowNodes.filter((n) => n.id !== node.id).map((n) => n.id);
  const isStartNode = startNodeId === node.id;

  const handleIdChange = (value: string) => {
    setEditingId(value);
    if (!value.trim()) {
      setIdError('ID cannot be empty');
    } else if (!isIdUnique(value, flowNodes, node.id)) {
      setIdError('ID already exists');
    } else {
      setIdError('');
    }
  };

  const handleIdBlur = () => {
    if (idError) {
      // Revert to the valid original ID when blurring with an error
      setEditingId(node.id);
      setIdError('');
    } else if (editingId.trim() !== node.id) {
      updateNodeId(node.id, editingId.trim());
    }
  };



  const handleAddEdge = () => {
    addFlowEdge(node.id, { to_node_id: '', condition: '' });
  };

  const handleUpdateEdge = (index: number, edge: FlowEdge) => updateFlowEdge(node.id, index, edge);
  const handleRemoveEdge = (index: number) => removeFlowEdge(node.id, index);

  return (
    <aside className="sidebar" aria-label="Node editor panel">
      <div className="sidebar-header">
        <h2>Node Editor</h2>
        {confirmingDelete ? (
          <span className="confirm-inline">
            <span className="confirm-label">Delete node?</span>
            <button className="btn-danger-sm" onClick={handleDeleteNode} autoFocus>Yes, delete</button>
            <button className="btn-ghost-sm" onClick={() => setConfirmingDelete(false)}>Cancel</button>
          </span>
        ) : (
          <button
            className="btn-danger-sm"
            onClick={() => setConfirmingDelete(true)}
            aria-label={`Delete node ${node.id}`}
          >
            Delete Node
          </button>
        )}
      </div>

      {nodeErrors.length > 0 && (
        <div className="error-box" role="alert">
          {nodeErrors.map((e, i) => (
            <div key={i} className="error-item">⚠ {e.message}</div>
          ))}
        </div>
      )}

      <div className="field-group">
        <label htmlFor="node-id-input">Node ID <span className="required" aria-hidden="true">*</span></label>
        <input
          id="node-id-input"
          className={`field-input ${idError ? 'field-error' : ''}`}
          value={editingId}
          onChange={(e) => handleIdChange(e.target.value)}
          onBlur={handleIdBlur}
          placeholder="unique-node-id"
          aria-required="true"
          aria-invalid={!!idError}
          aria-describedby={idError ? 'node-id-error' : undefined}
        />
        {idError && <span id="node-id-error" className="inline-error" role="alert">{idError}</span>}
      </div>

      <div className="field-group">
        <label htmlFor="node-description-input">Description <span className="required" aria-hidden="true">*</span></label>
        <textarea
          id="node-description-input"
          className={`field-input ${!node.description ? 'field-error' : ''}`}
          value={node.description}
          onChange={(e) => updateNodeDescription(node.id, e.target.value)}
          placeholder="What does this step do?"
          rows={2}
          aria-required="true"
          aria-invalid={!node.description}
          aria-describedby={!node.description ? 'node-description-error' : undefined}
        />
        {!node.description && (
          <span id="node-description-error" className="inline-error" role="alert">
            Description is required
          </span>
        )}
      </div>

      <div className="field-group">
        <label htmlFor="node-prompt-input">Prompt <span className="required" aria-hidden="true">*</span></label>
        <textarea
          id="node-prompt-input"
          className={`field-input ${!node.prompt ? 'field-error' : ''}`}
          value={node.prompt}
          onChange={(e) => updateNodePrompt(node.id, e.target.value)}
          placeholder="The prompt or message for this step…"
          rows={3}
          aria-required="true"
          aria-invalid={!node.prompt}
          aria-describedby={!node.prompt ? 'node-prompt-error' : undefined}
        />
        {!node.prompt && (
          <span id="node-prompt-error" className="inline-error" role="alert">
            Prompt is required
          </span>
        )}
      </div>

      <div className="field-group field-row">
        <label>Start Node</label>
        <button
          className={`toggle-btn ${isStartNode ? 'toggle-active' : ''}`}
          onClick={() => setStartNode(node.id)}
          disabled={isStartNode}
          aria-pressed={isStartNode}
          aria-label={isStartNode ? 'This is the start node' : 'Set this node as the start node'}
        >
          {isStartNode ? '✓ Start Node' : 'Set as Start'}
        </button>
      </div>

      <div className="section-divider" />
      <div className="section-header">
        <h3>Outgoing Edges</h3>
        <button className="btn-sm" onClick={handleAddEdge} aria-label="Add outgoing edge">
          + Add Edge
        </button>
      </div>

      {node.edges.length === 0 && (
        <p className="hint-text">No outgoing edges. Add one to connect to another node.</p>
      )}

      {node.edges.map((edge, idx) => {
        const edgeErrors = validationErrors.filter(
          (e) => e.nodeId === node.id && e.edgeIndex === idx
        );
        return (
          <EdgeCard
            key={idx}
            edge={edge}
            index={idx}
            otherNodeIds={otherNodeIds}
            errors={edgeErrors}
            onUpdate={handleUpdateEdge}
            onRemove={handleRemoveEdge}
          />
        );
      })}
    </aside>
  );
}
