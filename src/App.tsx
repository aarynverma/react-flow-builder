import { useState, useCallback, useEffect } from 'react';
import FlowCanvas from './components/Canvas/FlowCanvas';
import NodeSidebar from './components/Sidebar/NodeSidebar';
import JsonPreview from './components/JsonPreview/JsonPreview';
import Toolbar from './components/Toolbar/Toolbar';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

type ActivePanel = 'canvas' | 'edit' | 'json';

function useBreakpoint() {
  const [bp, setBp] = useState<'mobile' | 'tablet' | 'desktop'>(() => {
    if (typeof window === 'undefined') return 'desktop';
    const w = window.innerWidth;
    if (w < 640) return 'mobile';
    if (w < 1024) return 'tablet';
    return 'desktop';
  });

  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      if (w < 640) setBp('mobile');
      else if (w < 1024) setBp('tablet');
      else setBp('desktop');
    };
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return bp;
}

export default function App() {
  const bp = useBreakpoint();
  const [activePanel, setActivePanel] = useState<ActivePanel>('canvas');
  const [jsonVisible, setJsonVisible] = useState(false);

  const switchPanel = useCallback((p: ActivePanel) => setActivePanel(p), []);

  const isMobile = bp === 'mobile';
  const isTablet = bp === 'tablet';
  const isDesktop = bp === 'desktop';

  // Sidebar: always show on desktop/tablet; on mobile only when 'edit' tab active
  const showSidebar = isDesktop || isTablet || (isMobile && activePanel === 'edit');
  // Canvas: always show on desktop/tablet; on mobile only when 'canvas' tab active
  const showCanvas = isDesktop || isTablet || (isMobile && activePanel === 'canvas');
  // JSON: always show on desktop; on tablet when toggle is on; on mobile when 'json' tab active
  const showJson = isDesktop || (isTablet && jsonVisible) || (isMobile && activePanel === 'json');

  return (
    <ErrorBoundary>
      <div className="app-layout">
        <Toolbar
          showJsonToggle={isTablet}
          jsonVisible={jsonVisible}
          onToggleJson={() => setJsonVisible((v) => !v)}
          isMobile={isMobile}
        />
        <div className="main-content">
          {/* Sidebar panel */}
          <div
            className="panel-sidebar"
            style={isMobile ? { display: showSidebar ? 'flex' : 'none' } : undefined}
          >
            <NodeSidebar />
          </div>

          {/* Canvas panel — always rendered but hidden on mobile when not active */}
          <div
            className="panel-canvas"
            style={isMobile ? { display: showCanvas ? 'flex' : 'none' } : undefined}
          >
            <FlowCanvas />
          </div>

          {/* JSON panel */}
          {showJson && (
            <div className={`panel-json${isTablet ? ' tablet-slide' : ''}`}>
              <JsonPreview />
            </div>
          )}
        </div>

        {/* Bottom tab bar — mobile only */}
        {isMobile && (
          <nav className="mobile-tabs" role="tablist" aria-label="Panel navigation">
            <button
              role="tab"
              aria-selected={activePanel === 'canvas'}
              className={`mobile-tab${activePanel === 'canvas' ? ' active' : ''}`}
              onClick={() => switchPanel('canvas')}
            >
              <span className="mobile-tab-icon">⬡</span>
              <span className="mobile-tab-label">Canvas</span>
            </button>
            <button
              role="tab"
              aria-selected={activePanel === 'edit'}
              className={`mobile-tab${activePanel === 'edit' ? ' active' : ''}`}
              onClick={() => switchPanel('edit')}
            >
              <span className="mobile-tab-icon">✎</span>
              <span className="mobile-tab-label">Edit</span>
            </button>
            <button
              role="tab"
              aria-selected={activePanel === 'json'}
              className={`mobile-tab${activePanel === 'json' ? ' active' : ''}`}
              onClick={() => switchPanel('json')}
            >
              <span className="mobile-tab-icon">{'{}'}</span>
              <span className="mobile-tab-label">JSON</span>
            </button>
          </nav>
        )}
      </div>
    </ErrorBoundary>
  );
}
