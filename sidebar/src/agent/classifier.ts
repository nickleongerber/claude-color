/**
 * Hybrid Mode Classifier
 *
 * Determines whether a user request should be:
 * - DIRECT: Applied immediately (simple changes)
 * - SUGGEST: Shown as preview first (complex/major changes)
 */

export type ActionMode = 'direct' | 'suggest';

export interface ClassificationResult {
  mode: ActionMode;
  confidence: number;
  reason: string;
  suggestedPreview?: boolean;
}

// Patterns that indicate simple, direct-apply actions
const DIRECT_PATTERNS = [
  // Color changes
  /change.*color/i,
  /make.*(?:red|blue|green|yellow|purple|orange|pink|black|white|gray|grey)/i,
  /set.*fill/i,
  /update.*stroke/i,
  /color.*to/i,

  // Simple property changes
  /change.*opacity/i,
  /set.*opacity/i,
  /rotate.*(?:\d+|degrees)/i,
  /move.*(?:up|down|left|right)/i,
  /resize.*(?:to|\d+)/i,
  /scale/i,

  // Single shape modifications
  /round.*corners/i,
  /add.*shadow/i,
  /remove.*shadow/i,
  /change.*font/i,
  /update.*text/i,

  // Selection actions
  /select/i,
  /deselect/i,

  // Single deletions
  /delete.*(?:this|selected|shape)/i,
  /remove.*(?:this|selected|shape)/i,
];

// Patterns that indicate complex, preview-required actions
const SUGGEST_PATTERNS = [
  // Layout restructuring
  /redesign/i,
  /restructure/i,
  /reorganize/i,
  /rearrange.*(?:all|everything|layout)/i,
  /new.*layout/i,

  // Multiple creations
  /create.*(?:several|multiple|many|grid|list|cards)/i,
  /generate.*(?:design|layout|page|section)/i,
  /build.*(?:component|section|page)/i,
  /add.*(?:several|multiple|many)/i,

  // Major changes
  /replace.*all/i,
  /change.*everything/i,
  /update.*all/i,
  /modify.*all/i,

  // Design generation
  /design.*(?:for|from)/i,
  /create.*(?:ui|interface|button|card|form|nav|header|footer)/i,
  /make.*(?:ui|interface|component)/i,

  // Batch operations
  /batch/i,
  /all.*shapes/i,
  /every.*(?:shape|element)/i,

  // Style systems
  /apply.*(?:style|theme)/i,
  /consistent/i,
  /harmonize/i,
  /align.*(?:all|everything)/i,
];

// Keywords that boost direct confidence
const DIRECT_KEYWORDS = [
  'selected', 'this', 'current', 'single', 'one',
  'slightly', 'bit', 'little', 'adjust', 'tweak',
];

// Keywords that boost suggest confidence
const SUGGEST_KEYWORDS = [
  'all', 'every', 'multiple', 'several', 'many',
  'design', 'layout', 'create', 'generate', 'build',
  'complete', 'entire', 'whole', 'major', 'significant',
];

/**
 * Classify a user request to determine the action mode
 */
export function classifyRequest(request: string, selectionCount: number = 0): ClassificationResult {
  const lowerRequest = request.toLowerCase().trim();

  // Count pattern matches
  let directScore = 0;
  let suggestScore = 0;
  let matchedDirectPattern = '';
  let matchedSuggestPattern = '';

  // Check direct patterns
  for (const pattern of DIRECT_PATTERNS) {
    if (pattern.test(lowerRequest)) {
      directScore += 2;
      if (!matchedDirectPattern) {
        matchedDirectPattern = pattern.source;
      }
    }
  }

  // Check suggest patterns
  for (const pattern of SUGGEST_PATTERNS) {
    if (pattern.test(lowerRequest)) {
      suggestScore += 2;
      if (!matchedSuggestPattern) {
        matchedSuggestPattern = pattern.source;
      }
    }
  }

  // Check keywords
  for (const keyword of DIRECT_KEYWORDS) {
    if (lowerRequest.includes(keyword)) {
      directScore += 1;
    }
  }

  for (const keyword of SUGGEST_KEYWORDS) {
    if (lowerRequest.includes(keyword)) {
      suggestScore += 1;
    }
  }

  // Context adjustments

  // If something is selected and request is short, likely direct
  if (selectionCount > 0 && request.length < 50) {
    directScore += 1;
  }

  // If no selection and request mentions creating, likely suggest
  if (selectionCount === 0 && /create|make|add|build|generate/i.test(lowerRequest)) {
    suggestScore += 1;
  }

  // If request is a question, neither mode applies strongly
  if (request.trim().endsWith('?') || /^(?:what|how|why|can|could|should|would)/i.test(lowerRequest)) {
    directScore = Math.max(0, directScore - 2);
    suggestScore = Math.max(0, suggestScore - 2);
  }

  // Calculate confidence
  const totalScore = directScore + suggestScore;
  let mode: ActionMode;
  let confidence: number;
  let reason: string;

  if (totalScore === 0) {
    // Default to direct for ambiguous requests with selection
    mode = selectionCount > 0 ? 'direct' : 'suggest';
    confidence = 0.5;
    reason = 'Ambiguous request - defaulting based on selection context';
  } else if (directScore > suggestScore) {
    mode = 'direct';
    confidence = Math.min(0.95, 0.5 + (directScore - suggestScore) * 0.1);
    reason = matchedDirectPattern
      ? `Detected simple action pattern`
      : 'Request indicates a simple modification';
  } else if (suggestScore > directScore) {
    mode = 'suggest';
    confidence = Math.min(0.95, 0.5 + (suggestScore - directScore) * 0.1);
    reason = matchedSuggestPattern
      ? `Detected complex action pattern`
      : 'Request indicates a significant change';
  } else {
    // Tie - use selection context
    mode = selectionCount > 0 ? 'direct' : 'suggest';
    confidence = 0.6;
    reason = 'Equal pattern scores - using selection context';
  }

  return {
    mode,
    confidence,
    reason,
    suggestedPreview: mode === 'suggest' || confidence < 0.7,
  };
}

/**
 * Get a user-friendly description of the action mode
 */
export function getModeDescription(mode: ActionMode): string {
  switch (mode) {
    case 'direct':
      return 'This change will be applied directly to your design.';
    case 'suggest':
      return 'This change will be shown as a preview for your approval.';
  }
}

/**
 * Check if a tool call should trigger preview mode
 * Used to intercept tool calls and show preview instead of executing
 */
export function shouldPreviewToolCall(toolName: string, input: Record<string, unknown>): boolean {
  // Always preview batch operations
  if (toolName === 'canvas_modify' && input.action === 'batch') {
    return true;
  }

  // Preview multiple creates
  if (toolName === 'canvas_modify' && input.action === 'create') {
    // If creating multiple shapes at once, preview
    if (Array.isArray(input.commands) && input.commands.length > 1) {
      return true;
    }
  }

  // Preview style changes to multiple shapes
  if (toolName === 'canvas_style' && Array.isArray(input.shapeIds)) {
    return input.shapeIds.length > 3;
  }

  return false;
}

export default {
  classifyRequest,
  getModeDescription,
  shouldPreviewToolCall,
};
