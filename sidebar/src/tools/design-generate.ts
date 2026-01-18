/**
 * Design Generate Tool
 *
 * Tool for generating design elements from descriptions.
 * Produces multiple variants for user selection.
 */

import { buildSystemPrompt } from '../agent/prompts';

export interface GenerateRequest {
  prompt: string;
  targetFrame?: string;
  style?: 'minimal' | 'modern' | 'classic' | 'playful';
  variants?: number;
}

export interface GenerateVariant {
  id: string;
  name: string;
  description: string;
  shapes: GeneratedShape[];
  styles: Record<string, unknown>;
}

export interface GeneratedShape {
  type: 'rect' | 'ellipse' | 'frame' | 'text';
  x: number;
  y: number;
  width: number;
  height: number;
  fill?: string;
  stroke?: string;
  text?: string;
  children?: GeneratedShape[];
}

export interface GenerateResult {
  success: boolean;
  variants: GenerateVariant[];
  error?: string;
}

/**
 * Build the generate mode system prompt
 */
export function buildGeneratePrompt(request: GenerateRequest): string {
  const styleGuide = request.style
    ? getStyleGuide(request.style)
    : '';

  const variantCount = request.variants || 3;

  return `${buildSystemPrompt('generate')}

## Generation Request
Create ${variantCount} variants of: "${request.prompt}"

${styleGuide ? `### Style Guide\n${styleGuide}` : ''}

## Output Format
For each variant, output in this format:
[Variant 1: Brief description]
- List of shapes to create
- Style properties

Use the canvas_modify tool with action: "batch" to create each variant.
`;
}

/**
 * Get style guidelines for a style preset
 */
function getStyleGuide(style: GenerateRequest['style']): string {
  switch (style) {
    case 'minimal':
      return `
- Use limited color palette (2-3 colors max)
- Plenty of whitespace
- Simple geometric shapes
- Clean typography without decoration
`;

    case 'modern':
      return `
- Bold color accents on neutral backgrounds
- Rounded corners (8-16px)
- Subtle shadows for depth
- Sans-serif typography
`;

    case 'classic':
      return `
- Traditional color schemes
- Serif typography for headings
- Balanced, symmetrical layouts
- Subtle borders and dividers
`;

    case 'playful':
      return `
- Vibrant, saturated colors
- Irregular shapes and angles
- Bold, expressive typography
- Decorative elements
`;

    default:
      return '';
  }
}

/**
 * Parse generated shapes from AI response
 */
export function parseGeneratedShapes(response: string): GeneratedShape[] {
  const shapes: GeneratedShape[] = [];

  // Look for shape definitions in the response
  // This is a simplified parser - real implementation would be more robust
  const shapeMatches = response.matchAll(
    /create(?:Rect|Ellipse|Frame|Text)\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/gi
  );

  for (const match of shapeMatches) {
    const [, x, y, width, height] = match;
    const type = match[0].toLowerCase().includes('rect')
      ? 'rect'
      : match[0].toLowerCase().includes('ellipse')
        ? 'ellipse'
        : match[0].toLowerCase().includes('frame')
          ? 'frame'
          : 'text';

    shapes.push({
      type,
      x: parseInt(x, 10),
      y: parseInt(y, 10),
      width: parseInt(width, 10),
      height: parseInt(height, 10),
    });
  }

  return shapes;
}

/**
 * Create variant preview data
 */
export function createVariantPreview(
  variantIndex: number,
  description: string,
  shapes: GeneratedShape[]
): GenerateVariant {
  return {
    id: `variant-${Date.now()}-${variantIndex}`,
    name: `Variant ${variantIndex + 1}`,
    description,
    shapes,
    styles: {},
  };
}

/**
 * Common component templates
 */
export const COMPONENT_TEMPLATES = {
  button: {
    shapes: [
      { type: 'rect', x: 0, y: 0, width: 120, height: 40, fill: '#7c3aed' },
    ],
    styles: { cornerRadius: 8 },
  },
  card: {
    shapes: [
      { type: 'frame', x: 0, y: 0, width: 320, height: 200, fill: '#ffffff' },
    ],
    styles: { cornerRadius: 12, shadow: true },
  },
  input: {
    shapes: [
      { type: 'rect', x: 0, y: 0, width: 280, height: 44, fill: '#f5f5f5' },
    ],
    styles: { cornerRadius: 8, stroke: '#e0e0e0' },
  },
} as const;

export type ComponentTemplate = keyof typeof COMPONENT_TEMPLATES;

export default {
  buildGeneratePrompt,
  parseGeneratedShapes,
  createVariantPreview,
  COMPONENT_TEMPLATES,
};
