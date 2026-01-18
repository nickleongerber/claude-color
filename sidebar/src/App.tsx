import { useState } from 'react';
import './styles/App.css';

type Mode = 'chat' | 'generate' | 'critique';

function App() {
  const [mode, setMode] = useState<Mode>('chat');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    // Will be implemented in Phase 3
    console.log('Sending message:', inputValue);
    setInputValue('');
  };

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
        <span className="context-value">No selection</span>
      </div>

      {/* Content Area */}
      <div className="sidebar-content">
        <div className="welcome-message">
          <h2>Welcome to Claude Color</h2>
          <p>Your AI-powered design assistant.</p>
          <ul className="feature-list">
            <li><strong>Chat:</strong> Ask questions, request edits</li>
            <li><strong>Generate:</strong> Create new designs</li>
            <li><strong>Critique:</strong> Get design feedback</li>
          </ul>
          <p className="hint">Select elements on the canvas to provide context.</p>
        </div>
      </div>

      {/* Input Area */}
      <form className="input-area" onSubmit={handleSubmit}>
        <div className="input-container">
          <input
            type="text"
            className="message-input"
            placeholder={
              mode === 'chat' ? 'Ask anything...' :
              mode === 'generate' ? 'Describe what to create...' :
              'What should I analyze?'
            }
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
          />
          <button type="submit" className="send-btn" disabled={!inputValue.trim()}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z"/>
            </svg>
          </button>
        </div>
        <div className="context-buttons">
          <button type="button" className="context-btn active">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
              <rect x="2" y="2" width="10" height="10" rx="1" stroke="currentColor" fill="none" strokeWidth="1.5"/>
            </svg>
            Selection
          </button>
          <button type="button" className="context-btn">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
              <rect x="1" y="1" width="12" height="12" rx="1" stroke="currentColor" fill="none" strokeWidth="1.5"/>
            </svg>
            Screen
          </button>
        </div>
      </form>
    </div>
  );
}

export default App;
