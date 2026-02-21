import { useState } from 'react';
import { useFlowStore } from '../../hooks/useFlowStore';

export default function Toolbar() {
  const { clearAll, flowNodes, validationErrors } = useFlowStore();

  // Let FlowCanvas handle the viewport-aware position; dispatch a custom event
  const dispatchAddNode = () => window.dispatchEvent(new CustomEvent('flow:addNode'));
  const errorCount = validationErrors.length;
  const [confirming, setConfirming] = useState(false);

  const handleClearAll = () => {
    if (flowNodes.length === 0) return;
    setConfirming(true);
  };

  const handleConfirmClear = () => {
    clearAll();
    setConfirming(false);
  };

  return (
    <header className="toolbar" role="banner">
      <div className="toolbar-left">
        <span className="toolbar-logo" aria-label="Flow Builder application">⬡ Flow Builder</span>
        <span className="toolbar-meta" aria-live="polite">
          {flowNodes.length} node{flowNodes.length !== 1 ? 's' : ''}
        </span>
      </div>
      <div className="toolbar-right">
        {errorCount > 0 && (
          <span className="toolbar-errors" role="alert" aria-live="assertive">
            ⚠ {errorCount} validation error{errorCount !== 1 ? 's' : ''}
          </span>
        )}
        {confirming ? (
          <span className="confirm-inline">
            <span className="confirm-label">Clear all nodes?</span>
            <button className="btn-danger-sm" onClick={handleConfirmClear} autoFocus>Yes, clear</button>
            <button className="btn-ghost-sm" onClick={() => setConfirming(false)}>Cancel</button>
          </span>
        ) : (
          flowNodes.length > 0 && (
            <button
              className="btn-ghost-sm"
              onClick={handleClearAll}
              aria-label="Clear all nodes and edges"
            >
              Clear All
            </button>
          )
        )}
        <button className="btn-primary" onClick={dispatchAddNode} aria-label="Add a new node">
          + Add Node
        </button>
      </div>
    </header>
  );
}
