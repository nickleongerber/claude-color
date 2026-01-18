import { useState, useEffect, useCallback, useRef } from 'react';
import './styles/App.css';
import { Chat } from './components/Chat';
import { Generate } from './components/Generate';
import { Critique } from './components/Critique';
import { useBridge } from './bridge';
import type { ActionMode } from './agent/classifier';

type Mode = 'chat' | 'generate' | 'critique';

// Check if we're in an iframe
function isInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

// Agent message listeners
type AgentMessageCallback = (message: unknown) => void;
const agentMessageListeners: AgentMessageCallback[] = [];

function App() {
  const [mode, setMode] = useState<Mode>('chat');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectionCount, setSelectionCount] = useState(0);
  const { isAvailable, refreshSelection, selectedShapes } = useBridge();
  const requestCounterRef = useRef(0);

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

  // Stream chunk listeners
  const streamChunkListenersRef = useRef<((chunk: string) => void)[]>([]);

  // Listen for agent messages from parent window (when in iframe)
  useEffect(() => {
    if (!isInIframe()) return;

    function handleMessage(event: MessageEvent) {
      const { type, message, chunk } = event.data || {};

      // Handle agent messages forwarded from parent
      if (type === 'agent-message' && message) {
        console.log('[Sidebar] Received agent message:', message);
        agentMessageListeners.forEach(cb => cb(message));

        // Reset processing state when we get a response
        if (message.type === 'assistant' || message.type === 'error' || message.type === 'system') {
          setIsProcessing(false);
        }
      }

      // Handle stream chunks
      if (type === 'agent-stream-chunk' && chunk) {
        streamChunkListenersRef.current.forEach(cb => cb(chunk));
      }

      // Handle agent response completion
      if (type === 'sidebar-agent-response') {
        const { error, success } = event.data;
        if (error) {
          console.error('[Sidebar] Agent error:', error);
          setIsProcessing(false);
        }
        if (success) {
          console.log('[Sidebar] Agent message sent successfully');
        }
      }
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Expose agent API for Chat component (via window.claudeColor polyfill for iframe)
  useEffect(() => {
    if (!isInIframe()) return;

    // Create polyfill for window.claudeColor.agent when in iframe
    (window as unknown as { claudeColor?: { agent?: unknown } }).claudeColor = {
      agent: {
        sendMessage: async (message: string, options?: { mode?: string }) => {
          const requestId = `agent-${++requestCounterRef.current}-${Date.now()}`;
          window.parent.postMessage({
            type: 'sidebar-agent-message',
            requestId,
            message,
            mode: options?.mode || 'direct'
          }, '*');
        },
        onMessage: (callback: AgentMessageCallback) => {
          agentMessageListeners.push(callback);
          return () => {
            const index = agentMessageListeners.indexOf(callback);
            if (index > -1) agentMessageListeners.splice(index, 1);
          };
        },
        onStreamChunk: (callback: (chunk: string) => void) => {
          streamChunkListenersRef.current.push(callback);
          return () => {
            const index = streamChunkListenersRef.current.indexOf(callback);
            if (index > -1) streamChunkListenersRef.current.splice(index, 1);
          };
        }
      }
    };

    return () => {
      delete (window as unknown as { claudeColor?: unknown }).claudeColor;
    };
  }, []);

  // Send message to agent
  const handleSendMessage = useCallback(async (message: string, actionMode: ActionMode) => {
    // In iframe, use postMessage
    if (isInIframe()) {
      setIsProcessing(true);
      try {
        const requestId = `agent-${++requestCounterRef.current}-${Date.now()}`;
        window.parent.postMessage({
          type: 'sidebar-agent-message',
          requestId,
          message,
          mode: actionMode
        }, '*');
        // Don't await response - messages come asynchronously
      } catch (error) {
        console.error('[Sidebar] Failed to send agent message:', error);
      } finally {
        // Keep processing true until agent responds
        setTimeout(() => setIsProcessing(false), 1000);
      }
      return;
    }

    // Direct Electron context
    if (!window.claudeColor?.agent) {
      console.error('Agent not available');
      return;
    }

    setIsProcessing(true);
    try {
      await window.claudeColor.agent.sendMessage(message, { mode: actionMode });
    } finally {
      setIsProcessing(false);
    }
  }, []);

  // Handle generate request
  const handleGenerate = useCallback(async (prompt: string) => {
    const generateMessage = `Generate mode: Create a design element: ${prompt}. Generate 3 variants with different styles. Mark each variant with [Variant N: description].`;
    await handleSendMessage(generateMessage, 'suggest');
  }, [handleSendMessage]);

  // Handle critique request
  const handleCritique = useCallback(async () => {
    const context = selectionCount > 0
      ? `Analyze the ${selectionCount} selected element(s)`
      : 'Analyze the current design on canvas';

    const critiqueMessage = `Critique mode: ${context}. Check for accessibility issues first, then color, typography, and layout. Mark issues with [CRITICAL], [WARNING], or [SUGGESTION].`;
    await handleSendMessage(critiqueMessage, 'suggest');
  }, [handleSendMessage, selectionCount]);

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
