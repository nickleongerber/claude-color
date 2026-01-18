/**
 * Error Component
 *
 * Displays error messages with retry and dismiss options.
 * Used for both inline errors and error boundaries.
 */

import React, { useState } from 'react';
import './Error.css';

interface ErrorProps {
  error: Error | string;
  title?: string;
  onRetry?: () => void;
  onDismiss?: () => void;
  variant?: 'inline' | 'fullscreen' | 'toast';
}

export function Error({
  error,
  title = 'Something went wrong',
  onRetry,
  onDismiss,
  variant = 'inline',
}: ErrorProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const errorMessage = error instanceof Error ? error.message : String(error);
  const errorStack = error instanceof Error ? error.stack : undefined;

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    }
  };

  const handleDismiss = () => {
    if (onDismiss) {
      onDismiss();
    }
  };

  return (
    <div className={`error-container error-${variant}`}>
      <div className="error-icon">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
        </svg>
      </div>

      <div className="error-content">
        <h3 className="error-title">{title}</h3>
        <p className="error-message">{errorMessage}</p>

        {errorStack && (
          <button
            className="error-expand"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? 'Hide details' : 'Show details'}
          </button>
        )}

        {isExpanded && errorStack && (
          <pre className="error-stack">{errorStack}</pre>
        )}
      </div>

      <div className="error-actions">
        {onRetry && (
          <button className="error-btn retry" onClick={handleRetry}>
            Retry
          </button>
        )}
        {onDismiss && (
          <button className="error-btn dismiss" onClick={handleDismiss}>
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Error Boundary Component
 * Catches errors in child components and displays fallback UI.
 */

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('Error caught by boundary:', error, errorInfo);
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): React.ReactNode {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <Error
          error={this.state.error}
          title="Application Error"
          onRetry={this.handleRetry}
          variant="fullscreen"
        />
      );
    }

    return this.props.children;
  }
}

export default Error;
