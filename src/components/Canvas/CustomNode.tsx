import { memo } from 'react';
import { Handle, Position, NodeProps, Node } from '@xyflow/react';
import { NodeData } from '../../types/flow.types';
import { useFlowStore } from '../../hooks/useFlowStore';

type CustomNodeType = Node<NodeData>;

const CustomNode = memo(({ data, id, selected }: NodeProps<CustomNodeType>) => {
  const { setStartNode, deleteNode } = useFlowStore();

  const classes = [
    'custom-node',
    data.isStart && 'start-node',
    data.hasError && 'error-node',
    selected && 'selected-node',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes}>
      <Handle type="target" position={Position.Top} />

      {data.isStart && <span className="start-badge">START</span>}

      <div className="node-header">
        <span className="node-id">{data.label}</span>
        <div className="node-actions">
          {!data.isStart && (
            <button
              className="btn-icon btn-start"
              title="Set as start node"
              onClick={(e) => { e.stopPropagation(); setStartNode(id); }}
            >
              ⚑
            </button>
          )}
          <button
            className="btn-icon btn-delete"
            title="Delete node"
            onClick={(e) => { e.stopPropagation(); deleteNode(id); }}
          >
            ✕
          </button>
        </div>
      </div>

      {data.description && (
        <div className="node-description">
          {data.description.slice(0, 60)}{data.description.length > 60 ? '…' : ''}
        </div>
      )}

      {data.hasError && <div className="node-error-indicator">⚠ Has errors</div>}

      <Handle type="source" position={Position.Bottom} />
    </div>
  );
});

CustomNode.displayName = 'CustomNode';
export default CustomNode;
