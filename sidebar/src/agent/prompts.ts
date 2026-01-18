/**
 * Design Knowledge Prompts
 *
 * Provides design knowledge injection for AI prompts.
 * Knowledge is loaded from markdown files and injected into system prompts.
 */

// Knowledge modules - extracted key points for prompt injection
// Full knowledge files are in /knowledge/core/*.md

export const TYPOGRAPHY_KNOWLEDGE = `
## Typography Guidelines
- Use a consistent type scale (base 16px, ratio 1.25)
- Headings: line-height 1.2-1.3, body text: 1.5-1.6
- Optimal line length: 60-75 characters
- Limit to 2-3 font families maximum
- Create clear hierarchy with size and weight
`;

export const COLOR_KNOWLEDGE = `
## Color Guidelines
- WCAG AA: 4.5:1 for normal text, 3:1 for large text
- Use 60-30-10 rule: dominant, secondary, accent
- Semantic colors: green=success, yellow=warning, red=error, blue=info
- Don't rely on color alone for meaning
- Test for color blindness accessibility
`;

export const LAYOUT_KNOWLEDGE = `
## Layout Guidelines
- Use 8px grid system for spacing (8, 16, 24, 32, 48, 64)
- 12-column grid for flexible layouts
- Touch targets: minimum 44x44px on mobile
- Group related items with proximity
- Align elements intentionally for visual order
`;

export const ACCESSIBILITY_KNOWLEDGE = `
## Accessibility Guidelines
- All interactive elements need visible focus states
- Minimum touch target: 44x44px
- Don't disable zoom, use relative units (rem)
- Every form input needs a label
- Respect prefers-reduced-motion for animations
`;

/**
 * Get the complete design knowledge prompt
 */
export function getDesignKnowledgePrompt(): string {
  return `
# Design Knowledge

The following design principles should guide all modifications:

${TYPOGRAPHY_KNOWLEDGE}

${COLOR_KNOWLEDGE}

${LAYOUT_KNOWLEDGE}

${ACCESSIBILITY_KNOWLEDGE}

Apply these principles when:
- Creating new shapes or components
- Suggesting improvements
- Critiquing existing designs
- Generating design variations
`.trim();
}

/**
 * Get mode-specific prompt additions
 */
export function getModePrompt(mode: 'chat' | 'generate' | 'critique'): string {
  switch (mode) {
    case 'chat':
      return `
You are in Chat mode. Help the user with design tasks conversationally.
- Answer questions about their design
- Make requested modifications
- Offer suggestions when appropriate
- Explain your design decisions
`;

    case 'generate':
      return `
You are in Generate mode. Create new design elements from descriptions.
- Generate multiple variants when possible
- Apply design knowledge consistently
- Create production-ready elements
- Consider responsive behavior
- Explain your design choices
`;

    case 'critique':
      return `
You are in Critique mode. Analyze and provide feedback on designs.
- Identify accessibility issues first
- Check color contrast compliance
- Evaluate typography hierarchy
- Assess layout and spacing
- Suggest specific improvements
- Prioritize issues by severity
`;
  }
}

/**
 * Build a complete system prompt with design knowledge
 */
export function buildSystemPrompt(
  mode: 'chat' | 'generate' | 'critique',
  additionalContext?: string
): string {
  const parts = [
    `You are Claude Color, an AI-powered design assistant integrated into a professional design tool.`,
    '',
    getDesignKnowledgePrompt(),
    '',
    getModePrompt(mode),
  ];

  if (additionalContext) {
    parts.push('', '# Additional Context', additionalContext);
  }

  return parts.join('\n');
}

/**
 * Knowledge categories for reference
 */
export const KNOWLEDGE_CATEGORIES = [
  { id: 'typography', name: 'Typography', file: 'typography.md' },
  { id: 'color', name: 'Color', file: 'color.md' },
  { id: 'layout', name: 'Layout', file: 'layout.md' },
  { id: 'accessibility', name: 'Accessibility', file: 'accessibility.md' },
] as const;

export type KnowledgeCategory = typeof KNOWLEDGE_CATEGORIES[number]['id'];

export default {
  getDesignKnowledgePrompt,
  getModePrompt,
  buildSystemPrompt,
  TYPOGRAPHY_KNOWLEDGE,
  COLOR_KNOWLEDGE,
  LAYOUT_KNOWLEDGE,
  ACCESSIBILITY_KNOWLEDGE,
  KNOWLEDGE_CATEGORIES,
};
