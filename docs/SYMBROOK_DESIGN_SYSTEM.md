# Symbrook Strategies Design System Context

**Source:** `/Users/symbrook/Downloads/Symbrook Strategies Design System.zip`  
**Status:** Context for WO-0001 and future UI work  
**Purpose:** Preserve the relevant design-system guidance without requiring Codex to re-open the source archive before every task.

## 1. Brand Fit for Chiron-ACODEmy

Chiron-ACODEmy should inherit the Symbrook Strategies visual discipline while adapting it for a daily-use student SaaS product. The result should feel premium, focused, and mission-oriented, but not like a military costume or a marketing site.

Use the design system to create:

- a dark-first, polished SaaS workspace
- strong status hierarchy
- confident calls to action
- visible progress and evidence
- student-friendly daily-use workflows
- restrained premium accents

## 2. Voice

Voice should be:

- confident
- direct
- mission-oriented
- plain spoken
- free of hedging

Use military-adjacent language with restraint. Terms like "mission", "briefing", and "deployment-ready" can appear when they clarify the product experience, but the app should not become jargon-heavy.

No emoji.

Headlines should be short and decisive. Body text should explain complex learning or benefit concepts plainly.

## 3. Core Visual Tokens

Primary palette:

- crimson: `#df2531`
- black: `#000000`
- white: `#ffffff`
- page surface: `#0a0a0c`
- raised surface: `#131316`
- card surface: `#17171b`
- overlay surface: `#1e1e23`
- gold: `#d4a950`
- copper: `#b4703c`

Recommended use:

- Dark surfaces should carry the application shell.
- Crimson should indicate primary action, urgency, or active state.
- Gold/copper should indicate premium evidence, focus rings, highlights, or important progress.
- White should be reserved for headlines and key text.
- Use at most one crimson and one metal accent per view region.

Avoid:

- generic purple AI gradients
- decorative blobs/orbs
- cool clinical stock styling
- overly bright school colors

## 4. Typography

Available design-system fonts:

- Orbitron: display, navigation, and buttons; uppercase with tracking.
- Saira: body text, forms, and everyday UI.
- Audiowide: wordmark or rare identity moments.
- Turret Road: numbers, stats, progress values, and measurable evidence.
- Yuyu Short: rare decorative stamps only.

Rules:

- Do not set paragraphs in Orbitron or Audiowide.
- Use Saira for readable daily work.
- Use Turret Road for numeric progress and skill evidence.
- Use Orbitron sparingly so the app stays usable instead of theatrical.

## 5. Components and UI Feel

The source archive includes component examples for:

- buttons
- icon buttons
- inputs
- selects
- checkboxes
- radio controls
- switches
- badges
- tags
- cards
- stats
- tabs
- dialogs
- toasts
- tooltips

WO-0001 should use these as design guidance, not as a mandate to copy every component. The app should prioritize a functional student SaaS workspace over a brand showcase.

## 6. Spacing, Radius, and Motion

Use:

- 4px spacing scale
- 24px gutters
- 1160px max content container when a constrained content area is appropriate
- 10px radius for controls
- 18px radius for cards
- pill radius for tags/badges
- restrained 140ms hover and 260ms entrance motion
- no bounces
- no shrink scaling on press

Cards are acceptable for repeated records, summaries, stats, and contained tools. Do not nest cards inside cards.

## 7. Chiron Adaptation

Because Chiron-ACODEmy is a daily student learning product, apply the Symbrook system with these adjustments:

- keep the dark-first premium look, but preserve high readability for long sessions
- use crimson for primary actions and active navigation, not as a background flood
- use gold/copper for evidence, certification, and progress moments
- keep learning-path and knowledge-base views dense but calm
- make knowledge ingestion read as a command workflow—acquire, review, connect, use—not a decorative upload gallery
- let the assistant panel feel like part of the workspace, not a chatbot pasted onto the side
- avoid turning every label into military language

## 8. Implementation Note

The source archive contains binary font files and image assets. If those assets are available in the implementation environment, Codex may copy the required fonts into the app through an approved work order. If not, the MVP should still apply the documented tokens and use compatible local fallbacks until assets are added.
