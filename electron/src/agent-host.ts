/**
 * Agent Host - Claude Agent SDK Integration
 *
 * This module will host the Claude Agent SDK and provide
 * the AI capabilities for Claude Color.
 *
 * Implemented in Phase 3.
 */

import { BrowserWindow } from 'electron';

// Placeholder types - will be replaced with actual SDK types in Phase 3
interface AgentOptions {
  allowedTools: string[];
  systemPrompt?: string;
}

interface AgentMessage {
  type: 'text' | 'tool_use' | 'tool_result' | 'error';
  content: string;
}

interface CanvasContext {
  selection: unknown;
  shapeTree: unknown;
  styles: unknown;
}

// Agent state
let isAgentRunning = false;

/**
 * Initialize the agent host
 * Called once when the app starts
 */
export async function initializeAgentHost(): Promise<void> {
  console.log('Agent host initialized (SDK integration pending Phase 3)');
}

/**
 * Run a query through the agent
 * @param prompt - The user's prompt
 * @param context - Current canvas context
 * @param window - The main window for sending updates
 */
export async function runAgentQuery(
  prompt: string,
  context: CanvasContext,
  window: BrowserWindow
): Promise<void> {
  if (isAgentRunning) {
    throw new Error('Agent is already running');
  }

  isAgentRunning = true;

  try {
    // Phase 3: Replace with actual Agent SDK call
    // const options: AgentOptions = {
    //   allowedTools: ['canvas_read', 'canvas_modify', 'canvas_preview'],
    //   systemPrompt: DESIGN_SYSTEM_PROMPT,
    // };
    //
    // for await (const message of query({ prompt, options })) {
    //   window.webContents.send('agent:message', message);
    // }

    // Placeholder response for Phase 1-2
    const placeholderResponse: AgentMessage = {
      type: 'text',
      content: 'Agent SDK integration pending. This will work in Phase 3.',
    };

    window.webContents.send('agent:message', placeholderResponse);
  } finally {
    isAgentRunning = false;
  }
}

/**
 * Stop the currently running agent
 */
export function stopAgent(): void {
  // Phase 3: Implement agent cancellation
  isAgentRunning = false;
}

/**
 * Check if agent is currently running
 */
export function isRunning(): boolean {
  return isAgentRunning;
}

// Design system prompt - will be populated with knowledge modules
export const DESIGN_SYSTEM_PROMPT = `You are an AI design assistant integrated into Claude Color, a professional design tool.

You have access to the canvas and can:
- Read the current selection and shape tree
- Modify existing shapes (position, size, style)
- Create new shapes and components
- Preview changes before applying
- Critique designs for issues

Follow these design principles:
- Typography: Use proper hierarchy, 1.2-1.5 line height, max 75 chars per line
- Color: Ensure WCAG contrast (4.5:1 for text), use harmonious palettes
- Spacing: Follow 8px grid, consistent padding
- Layout: Consider visual weight, balance, and flow

Be helpful, precise, and respect the designer's creative vision.
`;
