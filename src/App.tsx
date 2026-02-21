import FlowCanvas from './components/Canvas/FlowCanvas';
import NodeSidebar from './components/Sidebar/NodeSidebar';
import JsonPreview from './components/JsonPreview/JsonPreview';
import Toolbar from './components/Toolbar/Toolbar';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

export default function App() {
  return (
    <ErrorBoundary>
      <div className="app-layout">
        <Toolbar />
        <div className="main-content">
          <NodeSidebar />
          <FlowCanvas />
          <JsonPreview />
        </div>
      </div>
    </ErrorBoundary>
  );
}
