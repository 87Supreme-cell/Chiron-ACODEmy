# Design Direction

**Status:** Draft for WO-0001  
**Purpose:** Give Codex enough visual and UX direction to build the first usable Chiron-ACODEmy MVP without drifting into a generic dashboard.

Related brand context:

- `docs/SYMBROOK_DESIGN_SYSTEM.md`

## 1. Product Feel

Chiron-ACODEmy should feel like private SaaS software for a student to interact with daily: calm, capable, focused, and built for repeated use. It is not a marketing site and should not open with a hero page. The first screen should be the working application.

The app should feel more like a polished student productivity platform than a school-themed course portal. It should make the operator feel oriented: what am I learning, what sources do I trust, what do I know, what should I do next, and what can the assistant help me reason through?

The visual system should adapt Symbrook Strategies' premium, mission-oriented brand language for a student learning product. It should feel disciplined and high-trust without becoming a military-themed interface.

## 2. First MVP Layout

Preferred structure:

- left sidebar for primary navigation
- top bar with profile/current workspace state
- main workspace for the selected view
- right-side AI/context panel when useful

Primary MVP views:

- Home: today view, active paths, progress, next actions
- Learning Paths: paths, goals, milestones, status
- Sources: websites and documents added to the knowledge base
- Knowledge Base: locally ingested documents and certification evidence, pasted learning material, operator review, search, links, and legacy notes
- Certifications: certification records and skill evidence
- Assistant: embedded chat with project-aware context
- Settings: local profile, storage, provider readiness, and safety controls

## 3. Visual Style

Use a restrained professional style:

- compact but not cramped
- clean hierarchy for scanning
- SaaS-quality polish suitable for daily student use
- clear status language
- strong empty states
- visible progress and evidence
- soft depth only where it clarifies grouping
- no oversized landing-page hero
- no generic purple-gradient AI dashboard
- no decorative blobs, orbs, or visual filler

Required visual direction:

- base: dark-first Symbrook surface system, led by near-black `#0a0a0c`
- accents: crimson `#df2531` for primary action and active state; gold `#d4a950` and copper `#b4703c` for progress, evidence, and premium highlights
- typography: Saira-style readable UI/body type, Orbitron-style uppercase display/navigation accents, Turret Road-style numeric/stat treatment
- cards: limited to repeated items, summaries, and records
- navigation: persistent and predictable
- tone: confident, direct, plain spoken, no emoji

## 4. Reference-Informed Patterns

Recent learning-platform patterns worth adapting:

- Modern learner hubs emphasize centralized navigation, clear next steps, and personalized learner views.
- Enterprise learning dashboards use progress, task cards, and profile/skill evidence to keep capability growth visible.
- AI learning companion products work best when chat is paired with study plans, concept gaps, citations, and suggested next actions.
- Personal knowledge systems benefit from source traceability, tags, and fast switching between timeline, topic, and conversational access.

Use these patterns as calibration, not as layouts to copy.

## 5. Interaction Standards

The MVP should include:

- add/edit/delete flows for local records
- confirmation before destructive actions
- empty states that help the operator start quickly
- loading/error states for future AI and crawler operations
- persisted local state
- clear distinction between source material, AI-generated summaries, and operator notes
- reviewed source/certification evidence visible to the assistant with named local citations and an explicit insufficient-evidence state

## 6. Assistant Experience

The assistant should feel embedded in the learning OS, not like an isolated chat box.

It should be designed to eventually:

- understand learning paths
- reference known sources and summaries
- account for current skill evidence
- create task plans from operator prompts
- propose app improvements only through the approved work-order process

For WO-0001, the assistant may be provider-ready or mocked if API/provider setup is not yet approved, but the UI should make the future contract clear.

## 7. MVP Design Acceptance

WO-0001 UI is acceptable when:

- the first screen is a usable app workspace
- the product feels like daily-use SaaS software for a student, not a static prototype
- the primary views are reachable from persistent navigation
- the UI communicates learning progress, knowledge sources, and assistant context
- local data can be created, edited, deleted, and persistently displayed
- layout works at typical laptop dimensions
- no feature text or marketing copy replaces actual functionality
