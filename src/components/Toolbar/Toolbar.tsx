import { useState } from 'react';
import { useFlowStore } from '../../hooks/useFlowStore';

interface ToolbarProps {
  showJsonToggle: boolean;
  jsonVisible: boolean;
  onToggleJson: () => void;
  isMobile: boolean;
}

export default function Toolbar({ showJsonToggle, jsonVisible, onToggleJson, isMobile }: ToolbarProps) {
  const { clearAll, flowNodes, validationErrors } = useFlowStore();
  const errorCount = validationErrors.length;
  const [confirming, setConfirming] = useState(false);

  const dispatchAddNode = () => window.dispatchEvent(new CustomEvent('flow:addNode'));

  return (
    <header className="toolbar" role="banner">
      <div className="toolbar-left">
        <span className="toolbar-logo" aria-label="Flow Builder">⬡ Flow Builder</span>
        {!isMobile && (
          <span className="toolbar-meta" aria-live="polite">
            {flowNodes.length} node{flowNodes.length !== 1 ? 's' : ''}
          </span>
        )}
      </div>
      <div className="toolbar-right">
        {errorCount > 0 && (
          <span className="toolbar-errors" role="alert" aria-live="assertive">
            ⚠{!isMobile && ` ${errorCount} error${errorCount !== 1 ? 's' : ''}`}
            {isMobile && <span style={{ marginLeft: 2 }}>{errorCount}</span>}
          </span>
        )}

        {/* Tablet-only: JSON panel toggle */}
        {showJsonToggle && (
          <button
            className={`btn-ghost-sm${jsonVisible ? ' btn-ghost-active' : ''}`}
            onClick={onToggleJson}
            aria-label={jsonVisible ? 'Hide JSON panel' : 'Show JSON panel'}
            aria-pressed={jsonVisible}
          >
            {'{ }'} JSON
          </button>
        )}

        {/* Clear All */}
        {confirming ? (
          <span className="confirm-inline">
            {!isMobile && <span className="confirm-label">Clear all?</span>}
            <button
              className="btn-danger-sm"
              onClick={() => { clearAll(); setConfirming(false); }}
              autoFocus
            >
              Yes
            </button>
            <button className="btn-ghost-sm" onClick={() => setConfirming(false)}>✕</button>
          </span>
        ) : (
          flowNodes.length > 0 && (
            <button
              className="btn-ghost-sm"
              onClick={() => setConfirming(true)}
              aria-label="Clear all nodes and edges"
            >
              {isMobile ? '🗑' : 'Clear All'}
            </button>
          )
        )}

        {/* Add Node */}
        <button className="btn-primary" onClick={dispatchAddNode} aria-label="Add a new node">
          {isMobile ? '+' : '+ Add Node'}
        </button>
      </div>
    </header>
  );
}
