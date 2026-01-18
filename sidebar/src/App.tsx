import { useState, useEffect } from 'react';
import './styles/App.css';
import { Chat } from './components/Chat';
import { Generate } from './components/Generate';
import { Critique } from './components/Critique';
import { useBridge } from './bridge';
import type { ActionMode } from './agent/classifier';

type Mode = 'chat' | 'generate' | 'critique';

function App() {
  const [mode, setMode] = useState<Mode>('chat');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectionCount, setSelectionCount] = useState(0);
  const { isAvailable, refreshSelection, selectedShapes } = useBridge();

  // Update selection count when selected shapes change
  useEffect(() => {
    setSelectionCount(selectedShapes.length);
  }, [selectedShapes]);

  // Periodically refresh selection
  useEffect(() => {
    if (!isAvailable) return;

    refreshSelection();
    const interval = setInterval(refreshSelection, 2000);
    return () => clearInterval(interval);
  }, [isAvailable, refreshSelection]);

  // Send message to agent
  async function handleSendMessage(message: string, actionMode: ActionMode) {
    if (!window.claudeColor?.agent) {
      console.error('Agent not available');
      return;
    }

    setIsProcessing(true);
    try {
      // Pass mode to agent so it can adjust behavior
      await window.claudeColor.agent.sendMessage(message, { mode: actionMode });
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle generate request
  async function handleGenerate(prompt: string) {
    if (!window.claudeColor?.agent) {
      console.error('Agent not available');
      return;
    }

    setIsProcessing(true);
    try {
      // Send generate request with context
      await window.claudeColor.agent.sendMessage(
        `Generate mode: Create a design element: ${prompt}. Generate 3 variants with different styles. Mark each variant with [Variant N: description].`,
        { mode: 'suggest' }
      );
    } finally {
      setIsProcessing(false);
    }
  }

  // Handle critique request
  async function handleCritique() {
    if (!window.claudeColor?.agent) {
      console.error('Agent not available');
      return;
    }

    setIsProcessing(true);
    try {
      // Send critique request
      const context = selectionCount > 0
        ? `Analyze the ${selectionCount} selected element(s)`
        : 'Analyze the current design on canvas';

      await window.claudeColor.agent.sendMessage(
        `Critique mode: ${context}. Check for accessibility issues first, then color, typography, and layout. Mark issues with [CRITICAL], [WARNING], or [SUGGESTION].`,
        { mode: 'suggest' }
      );
    } finally {
      setIsProcessing(false);
    }
  }

  if (isCollapsed) {
    return (
      <div className="sidebar collapsed">
        <button
          className="expand-btn"
          onClick={() => setIsCollapsed(false)}
          title="Expand sidebar"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path d="M7.646 4.646a.5.5 0 0 1 .708 0l5 5a.5.5 0 0 1 0 .708l-5 5a.5.5 0 0 1-.708-.708L12.293 10 7.646 5.354a.5.5 0 0 1 0-.708z"/>
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div className="sidebar">
      {/* Header */}
      <div className="sidebar-header">
        <h1 className="sidebar-title">Claude Color AI</h1>
        <button
          className="collapse-btn"
          onClick={() => setIsCollapsed(true)}
          title="Collapse sidebar"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"/>
          </svg>
        </button>
      </div>

      {/* Mode Tabs */}
      <div className="mode-tabs">
        <button
          className={`mode-tab ${mode === 'chat' ? 'active' : ''}`}
          onClick={() => setMode('chat')}
        >
          Chat
        </button>
        <button
          className={`mode-tab ${mode === 'generate' ? 'active' : ''}`}
          onClick={() => setMode('generate')}
        >
          Generate
        </button>
        <button
          className={`mode-tab ${mode === 'critique' ? 'active' : ''}`}
          onClick={() => setMode('critique')}
        >
          Critique
        </button>
      </div>

      {/* Context Indicator */}
      <div className="context-indicator">
        <span className="context-label">Context:</span>
        <span className="context-value">
          {!isAvailable ? (
            'Not connected'
          ) : selectionCount === 0 ? (
            'No selection'
          ) : (
            `${selectionCount} shape${selectionCount !== 1 ? 's' : ''} selected`
          )}
        </span>
        {isProcessing && <span className="processing-indicator">Processing...</span>}
      </div>

      {/* Content Area */}
      <div className="sidebar-content">
        {mode === 'chat' && (
          <Chat
            onSendMessage={handleSendMessage}
            isProcessing={isProcessing}
            selectionCount={selectionCount}
          />
        )}
        {mode === 'generate' && (
          <Generate
            onGenerate={handleGenerate}
            isProcessing={isProcessing}
          />
        )}
        {mode === 'critique' && (
          <Critique
            onCritique={handleCritique}
            isProcessing={isProcessing}
            selectionCount={selectionCount}
          />
        )}
      </div>
    </div>
  );
}

export default App;
