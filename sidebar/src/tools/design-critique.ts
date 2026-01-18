/**
 * Design Critique Tool
 *
 * Tool for analyzing designs and providing feedback.
 * Checks for accessibility, color, typography, and layout issues.
 */

import { buildSystemPrompt } from '../agent/prompts';

export interface CritiqueRequest {
  targetShapeIds?: string[];
  focusAreas?: CritiqueFocusArea[];
  severity?: 'all' | 'critical' | 'warnings';
}

export type CritiqueFocusArea =
  | 'accessibility'
  | 'color'
  | 'typography'
  | 'layout'
  | 'spacing';

export interface CritiqueIssue {
  type: CritiqueFocusArea;
  severity: 'critical' | 'warning' | 'suggestion';
  title: string;
  description: string;
  shapeId?: string;
  currentValue?: string;
  recommendedValue?: string;
  suggestion?: string;
}

export interface CritiqueResult {
  success: boolean;
  issues: CritiqueIssue[];
  summary: CritiqueSummary;
  error?: string;
}

export interface CritiqueSummary {
  totalIssues: number;
  criticalCount: number;
  warningCount: number;
  suggestionCount: number;
  overallScore: number; // 0-100
  areasAnalyzed: CritiqueFocusArea[];
}

/**
 * Build the critique mode system prompt
 */
export function buildCritiquePrompt(request: CritiqueRequest): string {
  const focusAreas = request.focusAreas || [
    'accessibility',
    'color',
    'typography',
    'layout',
    'spacing',
  ];

  return `${buildSystemPrompt('critique')}

## Critique Request
Analyze the design and report issues in the following areas:
${focusAreas.map((area) => `- ${area}`).join('\n')}

## Output Format
For each issue found, output in this format:
[CRITICAL]: Issue description (for accessibility violations)
[WARNING]: Issue description (for design problems)
[SUGGESTION]: Issue description (for improvements)

## Analysis Checklist

### Accessibility
- Check color contrast (WCAG AA: 4.5:1 for normal text)
- Verify touch target sizes (minimum 44x44px)
- Ensure text is readable at all sizes
- Check for color-only information

### Color
- Evaluate color harmony and consistency
- Check for proper use of semantic colors
- Assess color hierarchy
- Look for color blindness issues

### Typography
- Check type scale consistency
- Verify line height and spacing
- Assess heading hierarchy
- Check line lengths (60-75 char optimal)

### Layout
- Verify grid alignment
- Check visual balance
- Assess whitespace usage
- Look for alignment issues

### Spacing
- Check spacing consistency
- Verify 8px grid adherence
- Assess component spacing
- Look for crowded areas

Read the canvas first, then provide your analysis.
`;
}

/**
 * Accessibility check rules
 */
export const ACCESSIBILITY_RULES = [
  {
    id: 'contrast-aa',
    name: 'Color Contrast (AA)',
    description: 'Text must have 4.5:1 contrast ratio with background',
    severity: 'critical' as const,
    check: (_shape: Record<string, unknown>) => {
      // Simplified - real implementation would calculate contrast
      return true;
    },
  },
  {
    id: 'touch-target',
    name: 'Touch Target Size',
    description: 'Interactive elements must be at least 44x44px',
    severity: 'critical' as const,
    check: (shape: Record<string, unknown>) => {
      const width = (shape.width as number) || 0;
      const height = (shape.height as number) || 0;
      return width >= 44 && height >= 44;
    },
  },
  {
    id: 'text-size',
    name: 'Minimum Text Size',
    description: 'Body text should be at least 16px',
    severity: 'warning' as const,
    check: (shape: Record<string, unknown>) => {
      if (shape.type !== 'text') return true;
      const fontSize = (shape.fontSize as number) || 16;
      return fontSize >= 14;
    },
  },
];

/**
 * Design check rules
 */
export const DESIGN_RULES = [
  {
    id: 'spacing-grid',
    name: '8px Grid Spacing',
    description: 'Spacing should follow 8px grid',
    severity: 'suggestion' as const,
    check: (shape: Record<string, unknown>) => {
      const x = (shape.x as number) || 0;
      const y = (shape.y as number) || 0;
      return x % 8 === 0 && y % 8 === 0;
    },
  },
  {
    id: 'rounded-corners',
    name: 'Consistent Corner Radius',
    description: 'Corner radius should be consistent (4, 8, 12, 16px)',
    severity: 'suggestion' as const,
    check: (shape: Record<string, unknown>) => {
      const radius = (shape.cornerRadius as number) || 0;
      return [0, 4, 8, 12, 16, 24, 32].includes(radius);
    },
  },
];

/**
 * Calculate contrast ratio between two colors
 */
export function calculateContrast(_foreground: string, _background: string): number {
  // Simplified - real implementation would parse colors and calculate luminance
  // Returns a placeholder value
  return 4.5;
}

/**
 * Check if contrast meets WCAG AA standard
 */
export function meetsContrastAA(contrast: number, isLargeText: boolean): boolean {
  return isLargeText ? contrast >= 3 : contrast >= 4.5;
}

/**
 * Run all critique rules on shapes
 */
export function runCritiqueRules(shapes: Record<string, unknown>[]): CritiqueIssue[] {
  const issues: CritiqueIssue[] = [];
  const allRules = [...ACCESSIBILITY_RULES, ...DESIGN_RULES];

  for (const shape of shapes) {
    for (const rule of allRules) {
      if (!rule.check(shape)) {
        issues.push({
          type: rule.id.includes('contrast') || rule.id.includes('target') || rule.id.includes('text-size')
            ? 'accessibility'
            : rule.id.includes('spacing')
              ? 'spacing'
              : 'layout',
          severity: rule.severity,
          title: rule.name,
          description: rule.description,
          shapeId: shape.id as string,
        });
      }
    }
  }

  return issues;
}

export default {
  buildCritiquePrompt,
  runCritiqueRules,
  calculateContrast,
  meetsContrastAA,
  ACCESSIBILITY_RULES,
  DESIGN_RULES,
};
