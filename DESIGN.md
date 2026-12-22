
# Quiz Website — Design System

## 1. Visual Direction
- Premium dark educational SaaS dashboard.
- Modern, minimal, polished and professional.
- Dark navy and charcoal backgrounds.
- Electric violet and blue accent colors.
- Clear visual hierarchy and generous spacing.
- Subtle gradients and restrained glass effects.

## 2. Color Palette

| Token | Hex | Usage |
|---|---|---|
| Background | #090B16 | Main background |
| Surface | #111629 | Cards and panels |
| Elevated | #19213A | Modals and elevated cards |
| Primary | #8B5CF6 | Main actions |
| Secondary | #6366F1 | Secondary actions |
| Accent | #22D3EE | Highlights |
| Success | #22C55E | Correct answers |
| Error | #EF4444 | Incorrect answers |
| Text | #F8FAFC | Main text |
| Muted | #94A3B8 | Secondary text |

## 3. Typography
- Font: Inter.
- Headings: 600–700 weight.
- Body: 400–500 weight.
- Buttons: 500–600 weight.
- Use readable line heights.
- Avoid excessively small text.

## 4. Components

### Navigation
- Clean sidebar on desktop.
- Responsive navigation on mobile.
- Active navigation with violet highlight.
- Clear icons and labels.

### Cards
- Dark elevated surfaces.
- 12–18px corner radius.
- Subtle borders.
- Consistent padding.
- Hover transitions.

### Buttons
- Primary: Violet background.
- Secondary: Dark surface with border.
- Destructive: Red.
- Clear hover, focus, disabled and loading states.

### Quiz Interface
- Prominent question number.
- Clear progress indicator.
- Four answer options when applicable.
- Distinct selected-answer state.
- Correct and incorrect feedback.
- Clear next-question action.
- Visible countdown when timed quizzes are enabled.

### Dashboard
- Statistics cards.
- Recent quiz activity.
- Performance charts.
- Category-based quiz cards.
- User progress indicators.

### Forms
- Consistent input heights.
- Clear labels.
- Inline validation.
- Accessible focus indicators.

## 5. Layout
- Desktop: Sidebar + main content.
- Tablet: Collapsible navigation.
- Mobile: Single-column layout.
- Use consistent spacing based on 4px increments.
- Maintain comfortable content widths.

## 6. Motion
- Subtle transitions between screens.
- Smooth progress animations.
- Button hover feedback.
- Avoid excessive animation.
- Respect prefers-reduced-motion.

## 7. Design Rules
- No generic template-looking interfaces.
- No unnecessary gradients everywhere.
- No excessive glassmorphism.
- No random colors.
- No inconsistent border radii.
- No emoji replacing functional icons.
- Use Lucide icons consistently.
- Maintain visual consistency across all pages.

## 8. Responsive Design
- Test 320px, 375px, 768px, 1024px and 1440px.
- Avoid horizontal overflow.
- Ensure touch-friendly controls.
- Keep quiz answers readable on mobile.

## 9. Implementation Rules
- Reuse existing React components.
- Follow the current Tailwind setup.
- Maintain existing API integrations.
- Preserve authentication and database functionality.
- Use reusable design tokens.
- Do not replace working backend logic during UI redesign.
