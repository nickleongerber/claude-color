/**
 * Preview Component
 *
 * Shows a preview of proposed changes before applying them.
 * Users can accept or reject the changes.
 */

import { useState } from 'react';
import './Preview.css';

export interface PreviewChange {
  id: string;
  type: 'create' | 'update' | 'delete' | 'style';
  targetId?: string;
  description: string;
  details: Record<string, unknown>;
}

interface PreviewProps {
  changes: PreviewChange[];
  onAccept: () => Promise<void>;
  onReject: () => void;
  isApplying: boolean;
}

export function Preview({ changes, onAccept, onReject, isApplying }: PreviewProps) {
  const [expandedChange, setExpandedChange] = useState<string | null>(null);

  const getChangeIcon = (type: PreviewChange['type']) => {
    switch (type) {
      case 'create':
        return '+';
      case 'update':
        return '~';
      case 'delete':
        return '-';
      case 'style':
        return '*';
    }
  };

  const getChangeColor = (type: PreviewChange['type']) => {
    switch (type) {
      case 'create':
        return 'green';
      case 'update':
        return 'blue';
      case 'delete':
        return 'red';
      case 'style':
        return 'purple';
    }
  };

  const toggleExpanded = (id: string) => {
    setExpandedChange(expandedChange === id ? null : id);
  };

  return (
    <div className="preview-container">
      <div className="preview-header">
        <h3>Preview Changes</h3>
        <span className="preview-count">{changes.length} change{changes.length !== 1 ? 's' : ''}</span>
      </div>

      <div className="preview-changes">
        {changes.map((change) => (
          <div
            key={change.id}
            className={`preview-change ${getChangeColor(change.type)}`}
            onClick={() => toggleExpanded(change.id)}
          >
            <div className="change-header">
              <span className={`change-icon ${getChangeColor(change.type)}`}>
                {getChangeIcon(change.type)}
              </span>
              <span className="change-type">{change.type}</span>
              <span className="change-description">{change.description}</span>
            </div>
            {expandedChange === change.id && (
              <div className="change-details">
                <pre>{JSON.stringify(change.details, null, 2)}</pre>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="preview-actions">
        <button
          className="preview-btn reject"
          onClick={onReject}
          disabled={isApplying}
        >
          Reject
        </button>
        <button
          className="preview-btn accept"
          onClick={onAccept}
          disabled={isApplying}
        >
          {isApplying ? 'Applying...' : 'Accept'}
        </button>
      </div>
    </div>
  );
}

export default Preview;
