import { useState, useMemo, useRef } from 'react';
import { Light as SyntaxHighlighter } from 'react-syntax-highlighter';
import json from 'react-syntax-highlighter/dist/esm/languages/hljs/json';
import { atomOneDark } from 'react-syntax-highlighter/dist/esm/styles/hljs';
import { useFlowStore } from '../../hooks/useFlowStore';

SyntaxHighlighter.registerLanguage('json', json);

export default function JsonPreview() {
  const { flowNodes, startNodeId, validationErrors, importSchema } = useFlowStore();
  const [copied, setCopied] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const jsonStr = useMemo(
    () => JSON.stringify({ start_node_id: startNodeId, nodes: flowNodes }, null, 2),
    [flowNodes, startNodeId]
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonStr);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'flow-schema.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    // Read from DOM directly in case React state hasn't caught up (e.g. programmatic paste)
    const text = textareaRef.current?.value ?? importText;
    const result = importSchema(text.trim());
    if (result.success) {
      setImporting(false);
      setImportText('');
      setImportError('');
    } else {
      setImportError(result.error ?? 'Unknown error');
    }
  };

  const hasErrors = validationErrors.length > 0;

  return (
    <div className="json-preview">
      <div className="json-header">
        <div className="json-title-row">
          <h3>JSON Preview</h3>
          {hasErrors ? (
            <span className="badge badge-error">
              {validationErrors.length} error{validationErrors.length !== 1 ? 's' : ''}
            </span>
          ) : (
            <span className="badge badge-ok">✓ Valid</span>
          )}
        </div>
        <div className="json-actions">
          <button className="btn-sm" onClick={() => setImporting((v) => !v)}>
            {importing ? 'Cancel' : '↑ Import'}
          </button>
          <button className="btn-sm" onClick={handleCopy}>
            {copied ? '✓ Copied!' : '⎘ Copy'}
          </button>
          <button className="btn-sm" onClick={handleDownload}>↓ Download</button>
        </div>
      </div>

      {importing && (
        <div className="import-panel">
          <textarea
            ref={textareaRef}
            className="field-input import-textarea"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste your JSON schema here…"
            rows={6}
          />
          {importError && <div className="error-item">⚠ {importError}</div>}
          <button className="btn-primary" onClick={handleImport}>Import &amp; Reconstruct</button>
        </div>
      )}

      {hasErrors && (
        <div className="validation-errors">
          <div className="error-box-title">Validation Errors</div>
          {validationErrors.map((e, i) => (
            <div key={i} className="error-item">⚠ {e.message}</div>
          ))}
        </div>
      )}

      <div className="json-code-wrapper">
        <SyntaxHighlighter
          language="json"
          style={atomOneDark}
          customStyle={{ margin: 0, borderRadius: '0 0 8px 8px', fontSize: '12px', background: '#0f172a' }}
          wrapLongLines
        >
          {jsonStr}
        </SyntaxHighlighter>
      </div>
    </div>
  );
}
