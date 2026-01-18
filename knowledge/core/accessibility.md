# Accessibility Design Knowledge

## WCAG 2.1 Principles

### Perceivable
- Information must be presentable to users
- Provide text alternatives for non-text content
- Ensure content is distinguishable

### Operable
- UI components must be operable
- All functionality available from keyboard
- Give users enough time

### Understandable
- Information must be understandable
- Content is readable and predictable
- Help users avoid and correct mistakes

### Robust
- Content must be robust
- Compatible with current and future tools
- Works with assistive technologies

## Color Accessibility

### Contrast Requirements
- Normal text: 4.5:1 (AA), 7:1 (AAA)
- Large text: 3:1 (AA), 4.5:1 (AAA)
- UI components: 3:1

### Color Blindness
- 8% of men, 0.5% of women affected
- Don't use color as only indicator
- Common issues: red-green, blue-yellow

### Testing
- Use contrast checkers
- Test with grayscale
- Use color blindness simulators

## Touch Targets

### Minimum Sizes
- Mobile: 44x44px minimum
- Desktop: 24x24px minimum
- Recommended: 48x48px

### Spacing
- 8px minimum between targets
- More space for primary actions

## Focus States

### Requirements
- All interactive elements need visible focus
- Focus indicator: 2px minimum
- Contrast: 3:1 against adjacent colors

### Best Practices
- Don't remove outline, style it
- Focus should be obvious
- Match brand but be visible

## Text Accessibility

### Font Size
- Minimum: 16px for body
- Don't disable zoom
- Use relative units (rem, em)

### Line Height
- Minimum: 1.5 for body text
- Helps dyslexic readers

### Letter Spacing
- Slightly loose for readability
- Never too tight

## Motion and Animation

### Reduce Motion
- Respect prefers-reduced-motion
- Provide static alternatives
- Avoid flashing (3/second max)

### Animation Guidelines
- Keep duration short (200-500ms)
- Use easing, not linear
- Don't animate essential content

## Forms

### Labels
- Every input needs a label
- Labels above inputs preferred
- Don't use placeholder as label

### Error Handling
- Clear error messages
- Associate errors with fields
- Suggest corrections

### Required Fields
- Indicate required fields clearly
- Don't use color alone
- Consider marking optional instead

## Semantic Structure

### Headings
- Use heading levels properly (h1-h6)
- Don't skip levels
- One h1 per page

### Landmarks
- Use semantic HTML (nav, main, aside)
- Helps screen reader navigation
- Clear page structure

## Testing Checklist

1. Keyboard navigation works
2. Screen reader announces correctly
3. Zoom to 200% works
4. Colors have sufficient contrast
5. Focus states visible
6. Touch targets large enough
7. Animations respect preferences
8. Forms are accessible
9. Images have alt text
10. Headings are structured
