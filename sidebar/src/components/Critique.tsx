/**
 * Critique Mode Component
 *
 * Analyzes designs and provides feedback on issues and improvements.
 * Categorizes issues by type and severity.
 */

import { useState, useEffect } from 'react';
import './Critique.css';

export interface DesignIssue {
  id: string;
  type: 'accessibility' | 'color' | 'typography' | 'layout' | 'spacing';
  severity: 'critical' | 'warning' | 'suggestion';
  title: string;
  description: string;
  shapeId?: string;
  suggestion?: string;
}

interface CritiqueProps {
  onCritique: () => Promise<void>;
  isProcessing: boolean;
  selectionCount: number;
}

export function Critique({ onCritique, isProcessing, selectionCount }: CritiqueProps) {
  const [issues, setIssues] = useState<DesignIssue[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<string | null>(null);
  const [filter, setFilter] = useState<DesignIssue['type'] | 'all'>('all');
  const [hasCritiqued, setHasCritiqued] = useState(false);

  // Listen for critique results
  useEffect(() => {
    if (!window.claudeColor?.agent) return;

    const cleanup = window.claudeColor.agent.onMessage((rawMessage: unknown) => {
      const message = rawMessage as { type: string; content?: string };

      if (message.type === 'assistant' && message.content) {
        // Parse issues from response
        const parsedIssues = parseIssuesFromResponse(message.content);
        if (parsedIssues.length > 0) {
          setIssues(parsedIssues);
          setHasCritiqued(true);
        }
      }
    });

    return cleanup;
  }, []);

  function parseIssuesFromResponse(content: string): DesignIssue[] {
    const issues: DesignIssue[] = [];

    // Look for issue markers in the response
    const issuePatterns = [
      { regex: /\[CRITICAL\]:\s*(.+?)(?=\[|$)/gs, severity: 'critical' as const },
      { regex: /\[WARNING\]:\s*(.+?)(?=\[|$)/gs, severity: 'warning' as const },
      { regex: /\[SUGGESTION\]:\s*(.+?)(?=\[|$)/gs, severity: 'suggestion' as const },
    ];

    for (const pattern of issuePatterns) {
      const matches = content.matchAll(pattern.regex);
      for (const match of matches) {
        const [, text] = match;
        if (text.trim()) {
          issues.push({
            id: `issue-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            type: categorizeIssue(text),
            severity: pattern.severity,
            title: extractTitle(text),
            description: text.trim(),
          });
        }
      }
    }

    return issues;
  }

  function categorizeIssue(text: string): DesignIssue['type'] {
    const lower = text.toLowerCase();
    if (lower.includes('contrast') || lower.includes('accessible') || lower.includes('wcag')) {
      return 'accessibility';
    }
    if (lower.includes('color') || lower.includes('palette') || lower.includes('shade')) {
      return 'color';
    }
    if (lower.includes('font') || lower.includes('text') || lower.includes('type')) {
      return 'typography';
    }
    if (lower.includes('spacing') || lower.includes('margin') || lower.includes('padding')) {
      return 'spacing';
    }
    return 'layout';
  }

  function extractTitle(text: string): string {
    // Get first sentence or first 50 chars
    const firstSentence = text.split(/[.!?]/)[0];
    if (firstSentence.length > 50) {
      return firstSentence.substring(0, 47) + '...';
    }
    return firstSentence;
  }

  async function handleCritique() {
    if (isProcessing) return;
    setIssues([]);
    setHasCritiqued(false);
    await onCritique();
  }

  async function handleFixIssue(issue: DesignIssue) {
    if (!window.claudeColor?.agent || !issue.suggestion) return;

    await window.claudeColor.agent.sendMessage(
      `Fix issue: ${issue.description}. Suggested fix: ${issue.suggestion}`
    );
  }

  const filteredIssues =
    filter === 'all' ? issues : issues.filter((i) => i.type === filter);

  const issuesByCategory = {
    critical: issues.filter((i) => i.severity === 'critical').length,
    warning: issues.filter((i) => i.severity === 'warning').length,
    suggestion: issues.filter((i) => i.severity === 'suggestion').length,
  };

  const getSeverityColor = (severity: DesignIssue['severity']) => {
    switch (severity) {
      case 'critical':
        return 'red';
      case 'warning':
        return 'yellow';
      case 'suggestion':
        return 'blue';
    }
  };

  const getTypeIcon = (type: DesignIssue['type']) => {
    switch (type) {
      case 'accessibility':
        return 'A11y';
      case 'color':
        return 'Clr';
      case 'typography':
        return 'Typ';
      case 'layout':
        return 'Lay';
      case 'spacing':
        return 'Spc';
    }
  };

  return (
    <div className="critique-container">
      <div className="critique-header">
        <h2>Design Critique</h2>
        <p>Analyze your design for issues and improvements</p>
      </div>

      <div className="critique-action">
        <button
          className="critique-btn"
          onClick={handleCritique}
          disabled={isProcessing}
        >
          {isProcessing ? 'Analyzing...' : 'Analyze Design'}
        </button>
        {selectionCount > 0 && (
          <span className="critique-context">
            Analyzing {selectionCount} selected element{selectionCount !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {hasCritiqued && issues.length === 0 && !isProcessing && (
        <div className="critique-success">
          <span className="success-icon">&#10003;</span>
          <h3>No Issues Found</h3>
          <p>Your design looks great! No accessibility or design issues detected.</p>
        </div>
      )}

      {issues.length > 0 && (
        <>
          <div className="critique-summary">
            <div className={`summary-item ${issuesByCategory.critical > 0 ? 'critical' : ''}`}>
              <span className="summary-count">{issuesByCategory.critical}</span>
              <span className="summary-label">Critical</span>
            </div>
            <div className={`summary-item ${issuesByCategory.warning > 0 ? 'warning' : ''}`}>
              <span className="summary-count">{issuesByCategory.warning}</span>
              <span className="summary-label">Warnings</span>
            </div>
            <div className="summary-item suggestion">
              <span className="summary-count">{issuesByCategory.suggestion}</span>
              <span className="summary-label">Suggestions</span>
            </div>
          </div>

          <div className="critique-filters">
            <button
              className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All
            </button>
            <button
              className={`filter-btn ${filter === 'accessibility' ? 'active' : ''}`}
              onClick={() => setFilter('accessibility')}
            >
              A11y
            </button>
            <button
              className={`filter-btn ${filter === 'color' ? 'active' : ''}`}
              onClick={() => setFilter('color')}
            >
              Color
            </button>
            <button
              className={`filter-btn ${filter === 'typography' ? 'active' : ''}`}
              onClick={() => setFilter('typography')}
            >
              Type
            </button>
            <button
              className={`filter-btn ${filter === 'layout' ? 'active' : ''}`}
              onClick={() => setFilter('layout')}
            >
              Layout
            </button>
          </div>

          <div className="critique-issues">
            {filteredIssues.map((issue) => (
              <div
                key={issue.id}
                className={`issue-card ${getSeverityColor(issue.severity)} ${selectedIssue === issue.id ? 'expanded' : ''}`}
                onClick={() => setSelectedIssue(selectedIssue === issue.id ? null : issue.id)}
              >
                <div className="issue-header">
                  <span className={`issue-severity ${getSeverityColor(issue.severity)}`}>
                    {issue.severity}
                  </span>
                  <span className="issue-type">{getTypeIcon(issue.type)}</span>
                </div>
                <h4 className="issue-title">{issue.title}</h4>
                {selectedIssue === issue.id && (
                  <div className="issue-details">
                    <p className="issue-description">{issue.description}</p>
                    {issue.suggestion && (
                      <div className="issue-suggestion">
                        <strong>Suggestion:</strong> {issue.suggestion}
                        <button
                          className="fix-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleFixIssue(issue);
                          }}
                        >
                          Auto-fix
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default Critique;
