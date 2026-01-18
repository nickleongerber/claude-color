import { useState, useEffect, useRef, useMemo } from 'react';
import './Chat.css';
import { classifyRequest, ActionMode } from '../agent/classifier';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  toolName?: string;
  timestamp: Date;
  isStreaming?: boolean;
  actionMode?: ActionMode;
}

interface ChatProps {
  onSendMessage: (message: string, mode: ActionMode) => Promise<void>;
  isProcessing: boolean;
  selectionCount: number;
}

export function Chat({ onSendMessage, isProcessing, selectionCount }: ChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [streamingContent, setStreamingContent] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Classify the current input to show mode indicator
  const classification = useMemo(() => {
    if (!input.trim()) return null;
    return classifyRequest(input, selectionCount);
  }, [input, selectionCount]);

  // Listen for agent messages
  useEffect(() => {
    if (!window.claudeColor?.agent) return;

    const cleanup = window.claudeColor.agent.onMessage((rawMessage: unknown) => {
      const message = rawMessage as {
        type: string;
        content?: string;
        toolName?: string;
        error?: string;
      };

      if (message.type === 'assistant' && message.content) {
        // Complete the streaming message
        setStreamingContent('');
        addMessage({
          role: 'assistant',
          content: message.content,
        });
      } else if (message.type === 'tool_call') {
        addMessage({
          role: 'tool',
          content: `Using tool: ${message.toolName}`,
          toolName: message.toolName,
        });
      } else if (message.type === 'tool_result') {
        // Tool results are typically internal, but we can show them
        console.log('Tool result:', message);
      } else if (message.type === 'error') {
        addMessage({
          role: 'system',
          content: `Error: ${message.error}`,
        });
      } else if (message.type === 'system') {
        if (message.content === 'Query completed') {
          // Query completed, no action needed
        }
      }
    });

    return cleanup;
  }, []);

  // Listen for streaming chunks
  useEffect(() => {
    if (!window.claudeColor?.agent) return;

    const cleanup = window.claudeColor.agent.onStreamChunk((chunk: string) => {
      setStreamingContent((prev) => prev + chunk);
    });

    return cleanup;
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  function addMessage(msg: Omit<Message, 'id' | 'timestamp'>) {
    const newMessage: Message = {
      ...msg,
      id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, newMessage]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;

    const userMessage = input.trim();
    const mode = classification?.mode || 'direct';
    setInput('');

    // Add user message with classification info
    addMessage({
      role: 'user',
      content: userMessage,
      actionMode: mode,
    });

    // Clear any previous streaming content
    setStreamingContent('');

    // Send to agent with mode
    try {
      await onSendMessage(userMessage, mode);
    } catch (error) {
      addMessage({
        role: 'system',
        content: `Failed to send message: ${error}`,
      });
    }
  }

  function renderMessage(message: Message) {
    const isUser = message.role === 'user';
    const isTool = message.role === 'tool';
    const isSystem = message.role === 'system';

    return (
      <div
        key={message.id}
        className={`message ${message.role} ${isTool ? 'tool-message' : ''}`}
      >
        {!isUser && (
          <div className="message-avatar">
            {isTool ? (
              <span className="tool-icon">T</span>
            ) : isSystem ? (
              <span className="system-icon">!</span>
            ) : (
              <span className="ai-icon">C</span>
            )}
          </div>
        )}
        <div className="message-content">
          {isTool && message.toolName && (
            <div className="tool-name">{message.toolName}</div>
          )}
          <div className="message-text">{message.content}</div>
          <div className="message-meta">
            {isUser && message.actionMode && (
              <span className={`action-mode mode-${message.actionMode}`}>
                {message.actionMode === 'direct' ? 'Direct' : 'Preview'}
              </span>
            )}
            <span className="message-time">
              {message.timestamp.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-container">
      <div className="messages-container">
        {messages.length === 0 && !streamingContent ? (
          <div className="empty-state">
            <h2>Welcome to Claude Color</h2>
            <p>Your AI-powered design assistant.</p>
            <ul className="feature-list">
              <li>Ask questions about design</li>
              <li>Request canvas modifications</li>
              <li>Create new shapes and components</li>
              <li>Get design feedback</li>
            </ul>
            <p className="hint">Select elements on the canvas to provide context.</p>
          </div>
        ) : (
          <>
            {messages.map(renderMessage)}
            {streamingContent && (
              <div className="message assistant streaming">
                <div className="message-avatar">
                  <span className="ai-icon">C</span>
                </div>
                <div className="message-content">
                  <div className="message-text">{streamingContent}</div>
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input-form" onSubmit={handleSubmit}>
        {classification && (
          <div className={`mode-indicator mode-${classification.mode}`}>
            <span className="mode-label">
              {classification.mode === 'direct' ? 'Direct Edit' : 'Preview First'}
            </span>
            <span className="mode-confidence">
              {Math.round(classification.confidence * 100)}% confident
            </span>
          </div>
        )}
        <div className="input-row">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything..."
            disabled={isProcessing}
            className="chat-input"
          />
          <button
            type="submit"
            disabled={!input.trim() || isProcessing}
            className="send-button"
          >
            {isProcessing ? (
              <span className="loading-spinner"></span>
            ) : (
              <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
              </svg>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default Chat;
