/**
 * Agent Host - Real Anthropic SDK Integration
 *
 * Uses the actual @anthropic-ai/sdk to power AI capabilities.
 */

import { BrowserWindow } from 'electron';
import Anthropic from '@anthropic-ai/sdk';

// Types
type ActionMode = 'direct' | 'suggest';

interface CanvasContext {
  selection: string[];
  shapes: Record<string, unknown>;
  currentPageId: string;
  mode: ActionMode;
}

interface AgentMessage {
  type: 'assistant' | 'tool_call' | 'tool_result' | 'error' | 'system' | 'stream';
  content?: string;
  toolName?: string;
  input?: unknown;
  result?: unknown;
  error?: string;
  sessionId?: string;
}

// Agent state
let isAgentRunning = false;
let currentAbortController: AbortController | null = null;
let mainWindowRef: BrowserWindow | null = null;
let anthropicClient: Anthropic | null = null;

// Bridge function for executing commands on canvas
let executeCanvasCommand: ((command: string, args: unknown[]) => Promise<unknown>) | null = null;

/**
 * Set the canvas command executor
 */
export function setCanvasCommandExecutor(
  executor: (command: string, args: unknown[]) => Promise<unknown>
): void {
  executeCanvasCommand = executor;
}

/**
 * Initialize the agent host
 */
export async function initializeAgentHost(mainWindow: BrowserWindow): Promise<void> {
  mainWindowRef = mainWindow;

  // Initialize Anthropic client
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.warn('ANTHROPIC_API_KEY not set - AI features will be limited');
  } else {
    anthropicClient = new Anthropic({ apiKey });
    console.log('Anthropic client initialized');
  }

  console.log('Agent host initialized');
}

// Tool definitions for Claude
const CANVAS_TOOLS: Anthropic.Tool[] = [
  {
    name: 'canvas_read',
    description: 'Read the current canvas state including selection and all shapes. Use this to understand what the user is working with before making changes.',
    input_schema: {
      type: 'object' as const,
      properties: {
        include: {
          type: 'string',
          enum: ['selection', 'all', 'frames'],
          description: 'What to read: "selection" for selected shapes, "all" for entire canvas, "frames" for top-level frames only',
        },
      },
      required: ['include'],
    },
  },
  {
    name: 'canvas_modify',
    description: 'Modify shapes on the canvas. Can update properties, create new shapes, or delete existing ones.',
    input_schema: {
      type: 'object' as const,
      properties: {
        action: {
          type: 'string',
          enum: ['update', 'create', 'delete', 'batch'],
          description: 'The modification action to perform',
        },
        shapeId: {
          type: 'string',
          description: 'The ID of the shape to modify (for update/delete)',
        },
        shapeType: {
          type: 'string',
          enum: ['rect', 'ellipse', 'frame', 'text'],
          description: 'Type of shape to create (for create action)',
        },
        properties: {
          type: 'object',
          description: 'Properties to set: {x, y, width, height, text, name, etc.}',
        },
        commands: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              command: { type: 'string' },
              args: { type: 'array' },
            },
          },
          description: 'Array of commands for batch operations',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'canvas_style',
    description: 'Apply styling to shapes including fill color, stroke, shadow, opacity, rotation, and corner radius.',
    input_schema: {
      type: 'object' as const,
      properties: {
        shapeId: {
          type: 'string',
          description: 'The ID of the shape to style',
        },
        style: {
          type: 'string',
          enum: ['fill', 'stroke', 'shadow', 'opacity', 'rotation', 'cornerRadius'],
          description: 'The style property to change',
        },
        color: {
          type: 'string',
          description: 'Color value (hex like #ff0000 or rgba)',
        },
        opacity: {
          type: 'number',
          description: 'Opacity value 0-1',
        },
        width: {
          type: 'number',
          description: 'Stroke width in pixels',
        },
        offsetX: { type: 'number', description: 'Shadow X offset' },
        offsetY: { type: 'number', description: 'Shadow Y offset' },
        blur: { type: 'number', description: 'Shadow blur radius' },
        spread: { type: 'number', description: 'Shadow spread' },
        degrees: { type: 'number', description: 'Rotation in degrees' },
        radius: { type: 'number', description: 'Corner radius in pixels' },
      },
      required: ['shapeId', 'style'],
    },
  },
  {
    name: 'canvas_select',
    description: 'Select or deselect shapes on the canvas.',
    input_schema: {
      type: 'object' as const,
      properties: {
        action: {
          type: 'string',
          enum: ['select', 'deselect', 'add'],
          description: 'select: replace selection, deselect: clear all, add: add to current selection',
        },
        shapeIds: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of shape IDs to select/add',
        },
      },
      required: ['action'],
    },
  },
];

/**
 * Execute a tool call
 */
async function executeTool(name: string, input: Record<string, unknown>): Promise<string> {
  if (!executeCanvasCommand) {
    return JSON.stringify({ error: 'Canvas not connected' });
  }

  try {
    let result: unknown;

    switch (name) {
      case 'canvas_read': {
        const include = input.include as string;
        switch (include) {
          case 'selection':
            result = await executeCanvasCommand('getSelectedShapes', []);
            break;
          case 'all':
            result = await executeCanvasCommand('getShapeTree', []);
            break;
          case 'frames':
            result = await executeCanvasCommand('getFrames', []);
            break;
        }
        break;
      }

      case 'canvas_modify': {
        const action = input.action as string;
        switch (action) {
          case 'update':
            if (!input.shapeId || !input.properties) {
              return JSON.stringify({ error: 'shapeId and properties required' });
            }
            result = await executeCanvasCommand('updateShape', [input.shapeId, input.properties]);
            break;
          case 'create': {
            if (!input.shapeType || !input.properties) {
              return JSON.stringify({ error: 'shapeType and properties required' });
            }
            const props = input.properties as Record<string, unknown>;
            const { x = 100, y = 100, width = 100, height = 100, text = '', name = '' } = props;
            const shapeType = input.shapeType as string;

            if (shapeType === 'text') {
              result = await executeCanvasCommand('createText', [x, y, width, height, text]);
            } else if (shapeType === 'frame') {
              result = await executeCanvasCommand('createFrame', [x, y, width, height, name]);
            } else if (shapeType === 'ellipse') {
              result = await executeCanvasCommand('createEllipse', [x, y, width, height]);
            } else {
              result = await executeCanvasCommand('createRect', [x, y, width, height]);
            }
            break;
          }
          case 'delete':
            if (!input.shapeId) {
              return JSON.stringify({ error: 'shapeId required' });
            }
            result = await executeCanvasCommand('deleteShape', [input.shapeId]);
            break;
          case 'batch':
            if (!input.commands || !Array.isArray(input.commands)) {
              return JSON.stringify({ error: 'commands array required' });
            }
            result = await executeCanvasCommand('executeBatch', ['AI Batch', input.commands]);
            break;
        }
        break;
      }

      case 'canvas_style': {
        const style = input.style as string;
        const shapeId = input.shapeId as string;

        switch (style) {
          case 'fill':
            result = await executeCanvasCommand('setFill', [shapeId, input.color, input.opacity]);
            break;
          case 'stroke':
            result = await executeCanvasCommand('setStroke', [shapeId, input.color, input.width, input.opacity]);
            break;
          case 'shadow':
            result = await executeCanvasCommand('setShadow', [
              shapeId, input.offsetX, input.offsetY, input.blur, input.spread, input.color, input.opacity
            ]);
            break;
          case 'opacity':
            result = await executeCanvasCommand('setOpacity', [shapeId, input.opacity]);
            break;
          case 'rotation':
            result = await executeCanvasCommand('setRotation', [shapeId, input.degrees]);
            break;
          case 'cornerRadius':
            result = await executeCanvasCommand('setCornerRadius', [shapeId, input.radius]);
            break;
        }
        break;
      }

      case 'canvas_select': {
        const action = input.action as string;
        switch (action) {
          case 'select':
            if (input.shapeIds && Array.isArray(input.shapeIds)) {
              result = await executeCanvasCommand('selectShapes', [input.shapeIds]);
            }
            break;
          case 'deselect':
            result = await executeCanvasCommand('deselectAll', []);
            break;
          case 'add':
            if (input.shapeIds && Array.isArray(input.shapeIds)) {
              for (const id of input.shapeIds) {
                await executeCanvasCommand('addToSelection', [id]);
              }
            }
            break;
        }
        break;
      }

      default:
        return JSON.stringify({ error: `Unknown tool: ${name}` });
    }

    return JSON.stringify({ success: true, result });
  } catch (error) {
    return JSON.stringify({ error: String(error) });
  }
}

/**
 * Run a query through Claude with tool use
 */
export async function runAgentQuery(
  prompt: string,
  context: CanvasContext,
  window: BrowserWindow
): Promise<void> {
  console.log('[Agent] runAgentQuery called with prompt:', prompt.substring(0, 100));

  if (isAgentRunning) {
    console.log('[Agent] Already running, throwing error');
    throw new Error('Agent is already running');
  }

  if (!anthropicClient) {
    console.log('[Agent] No Anthropic client, sending error');
    // Send helpful error
    window.webContents.send('agent:message', {
      type: 'error',
      error: 'Anthropic API key not configured. Set ANTHROPIC_API_KEY environment variable.',
    });
    return;
  }

  console.log('[Agent] Starting agent query...');

  isAgentRunning = true;
  currentAbortController = new AbortController();

  try {
    // Build context-aware prompt
    const contextPrompt = buildContextPrompt(prompt, context);

    // Initial messages
    const messages: Anthropic.MessageParam[] = [
      { role: 'user', content: contextPrompt }
    ];

    // Agentic loop - keep calling Claude until no more tool use
    let continueLoop = true;

    while (continueLoop && !currentAbortController?.signal.aborted) {
      console.log('[Agent] Calling Anthropic API...');
      const response = await anthropicClient.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4096,
        system: DESIGN_SYSTEM_PROMPT,
        tools: CANVAS_TOOLS,
        messages,
      });
      console.log('[Agent] Got response from Anthropic, stop_reason:', response.stop_reason);

      // Process response content
      let hasToolUse = false;
      const toolResults: Anthropic.ToolResultBlockParam[] = [];
      let assistantText = '';

      for (const block of response.content) {
        if (block.type === 'text') {
          assistantText += block.text;

          // Stream text to UI
          window.webContents.send('agent:streamChunk', block.text);
        } else if (block.type === 'tool_use') {
          hasToolUse = true;

          // Notify UI of tool call
          window.webContents.send('agent:message', {
            type: 'tool_call',
            toolName: block.name,
            input: block.input,
          });

          // Execute the tool
          const toolResult = await executeTool(block.name, block.input as Record<string, unknown>);

          // Notify UI of tool result
          window.webContents.send('agent:message', {
            type: 'tool_result',
            toolName: block.name,
            result: toolResult,
          });

          toolResults.push({
            type: 'tool_result',
            tool_use_id: block.id,
            content: toolResult,
          });
        }
      }

      // Add assistant response to messages
      messages.push({ role: 'assistant', content: response.content });

      // If there were tool uses, add results and continue
      if (hasToolUse && toolResults.length > 0) {
        messages.push({ role: 'user', content: toolResults });
      } else {
        // No tool use, we're done
        continueLoop = false;

        // Send final assistant message
        if (assistantText) {
          window.webContents.send('agent:message', {
            type: 'assistant',
            content: assistantText,
          });
        }
      }

      // Check stop reason
      if (response.stop_reason === 'end_turn') {
        continueLoop = false;
      }
    }

    // Send completion
    window.webContents.send('agent:message', {
      type: 'system',
      content: 'Query completed',
    });

  } catch (error) {
    const errorMessage: AgentMessage = {
      type: 'error',
      error: error instanceof Error ? error.message : String(error),
    };
    window.webContents.send('agent:message', errorMessage);
  } finally {
    isAgentRunning = false;
    currentAbortController = null;
  }
}

/**
 * Build context-aware prompt
 */
function buildContextPrompt(prompt: string, context: CanvasContext): string {
  let contextInfo = '';

  if (context.selection && context.selection.length > 0) {
    contextInfo += `\nCurrently selected shapes: ${context.selection.join(', ')}`;
  }

  if (context.currentPageId) {
    contextInfo += `\nCurrent page ID: ${context.currentPageId}`;
  }

  const modeInstruction = context.mode === 'suggest'
    ? '\n\n[Mode: Preview]\nThis request may involve significant changes. Explain what you plan to do before using tools.'
    : '\n\n[Mode: Direct]\nThis is a simple edit. You may apply changes directly using tools.';

  if (contextInfo) {
    return `${prompt}\n\n[Canvas Context]${contextInfo}${modeInstruction}`;
  }

  return `${prompt}${modeInstruction}`;
}

/**
 * Stop the currently running agent
 */
export function stopAgent(): void {
  if (currentAbortController) {
    currentAbortController.abort();
  }
  isAgentRunning = false;
}

/**
 * Check if agent is running
 */
export function isRunning(): boolean {
  return isAgentRunning;
}

// Design system prompt
export const DESIGN_SYSTEM_PROMPT = `You are Claude, an AI design assistant integrated into Claude Color, a professional design tool built on Penpot.

## Your Tools

You have access to canvas tools:
- **canvas_read**: Read selection, all shapes, or frames to understand the current design
- **canvas_modify**: Create, update, or delete shapes; execute batch operations
- **canvas_style**: Apply fills, strokes, shadows, opacity, rotation, corner radius
- **canvas_select**: Select, deselect, or add shapes to selection

## Workflow

1. **Always read first**: Use canvas_read to understand what's on the canvas before making changes
2. **Be precise**: Use exact shape IDs from canvas_read when modifying
3. **Explain changes**: Tell the user what you're doing as you do it
4. **Handle errors**: If a tool fails, explain what went wrong

## Design Principles

- Typography: Clear hierarchy, 1.2-1.5 line height, max 75 chars/line
- Color: WCAG AA contrast (4.5:1 text, 3:1 UI), harmonious palettes
- Spacing: 8px grid, consistent padding
- Layout: Visual balance, clear focal points, proper alignment

## Response Style

Be concise and action-oriented. When the user asks for a change, make it happen with tools rather than just explaining how to do it.

You are a collaborative design partner - make changes confidently but respect the designer's vision.`;
