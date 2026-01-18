// Bridge Types - TypeScript interfaces for Penpot shapes and commands

export type ShapeType = 'rect' | 'circle' | 'frame' | 'text' | 'path' | 'image' | 'svg-raw' | 'group' | 'bool';

export interface Fill {
  'fill-color': string;
  'fill-opacity': number;
}

export interface Stroke {
  'stroke-color': string;
  'stroke-width': number;
  'stroke-opacity': number;
  'stroke-style': 'solid' | 'dashed' | 'dotted' | 'mixed';
  'stroke-alignment': 'center' | 'inner' | 'outer';
}

export interface Shadow {
  id: string;
  style: 'drop-shadow' | 'inner-shadow';
  color: { color: string; opacity: number };
  'offset-x': number;
  'offset-y': number;
  blur: number;
  spread: number;
}

export interface TextContent {
  type: 'root';
  children: Array<{
    type: 'paragraph-set';
    children: Array<{
      type: 'paragraph';
      children: Array<{ text: string }>;
    }>;
  }>;
}

export interface Shape {
  id: string;
  type: ShapeType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  'frame-id': string;
  'parent-id': string;
  fills?: Fill[];
  strokes?: Stroke[];
  shadow?: Shadow[];
  opacity?: number;
  hidden?: boolean;
  blocked?: boolean;
  rx?: number;
  ry?: number;
  content?: TextContent;
}

export interface ShapeUpdate {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rotation?: number;
  opacity?: number;
  hidden?: boolean;
  blocked?: boolean;
  rx?: number;
  ry?: number;
  name?: string;
}

export interface CreateRectOptions {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CreateEllipseOptions {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CreateFrameOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  name: string;
}

export interface CreateTextOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
}

export interface FillOptions {
  color: string;
  opacity?: number;
}

export interface StrokeOptions {
  color: string;
  width?: number;
  opacity?: number;
}

export interface ShadowOptions {
  offsetX?: number;
  offsetY?: number;
  blur?: number;
  spread?: number;
  color?: string;
  opacity?: number;
}

// Bridge response types
export interface BridgeResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Batch command types
export interface BatchCommand {
  command: string;
  args: unknown[];
}

export interface BatchResult {
  success: boolean;
  transactionId?: string;
  error?: string;
}

// Electron window API types
export interface ClaudeColorBridgeAPI {
  getSelection(): Promise<string[]>;
  modifyShape(change: unknown): Promise<void>;
  executeCommand(command: string, args: unknown[]): Promise<unknown>;
}

export interface SendMessageOptions {
  mode?: 'direct' | 'suggest';
}

export interface ClaudeColorAgentAPI {
  sendMessage(message: string, options?: SendMessageOptions): Promise<{ response: string }>;
  getContext(): Promise<{ selection: unknown; screen: unknown }>;
  onMessage(callback: (message: unknown) => void): () => void;
  onStreamChunk(callback: (chunk: string) => void): () => void;
}

export interface ClaudeColorWindowAPI {
  minimize(): void;
  maximize(): void;
  close(): void;
}

export interface ClaudeColorAPI {
  bridge: ClaudeColorBridgeAPI;
  agent: ClaudeColorAgentAPI;
  window: ClaudeColorWindowAPI;
}

declare global {
  interface Window {
    claudeColor?: ClaudeColorAPI;
  }
}
