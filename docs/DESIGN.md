---
name: Chiron-ACODEmy
description: A private learning operations desk that turns trusted evidence into the next action.
colors:
  page: "#0a0a0c"
  sidebar: "#0d0d10"
  raised: "#131316"
  card: "#17171b"
  overlay: "#1e1e23"
  line: "#2a292e"
  line-soft: "#222126"
  text: "#f5f3f1"
  muted: "#a6a1a1"
  dim: "#918b8f"
  crimson: "#df2531"
  crimson-dark: "#a91622"
  gold: "#d4a950"
  copper: "#b4703c"
  success: "#78b88a"
typography:
  display:
    fontFamily: "Saira, sans-serif"
    fontSize: "clamp(42px, 6vw, 78px)"
    fontWeight: 620
    lineHeight: 0.98
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Saira, sans-serif"
    fontSize: "34px"
    fontWeight: 580
    lineHeight: 1.15
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Orbitron, sans-serif"
    fontSize: "15px"
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: "0.04em"
  body:
    fontFamily: "Saira, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  label:
    fontFamily: "Orbitron, sans-serif"
    fontSize: "9px"
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: "0.12em"
  numeric:
    fontFamily: "Turret Road, sans-serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.04em"
rounded:
  icon: "9px"
  control: "10px"
  panel: "14px"
  card: "18px"
  dialog: "20px"
  pill: "999px"
spacing:
  1: "4px"
  2: "8px"
  3: "12px"
  4: "16px"
  5: "20px"
  6: "24px"
  8: "32px"
components:
  button-primary:
    backgroundColor: "{colors.crimson}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 15px"
    height: "40px"
  button-primary-active:
    backgroundColor: "{colors.crimson-dark}"
    textColor: "{colors.text}"
  button-secondary:
    backgroundColor: "{colors.overlay}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 15px"
    height: "40px"
  input:
    backgroundColor: "{colors.card}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "42px"
  badge:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
    height: "21px"
  card-record:
    backgroundColor: "{colors.card}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: "21px"
---

# Design System: Chiron-ACODEmy

## Overview

**Creative North Star: "The Evidence Operations Desk"**

Chiron-ACODEmy is an operate-mode studio control surface for one student. Near-black graphite planes, hairline seams, compact records, and locally bundled Symbrook type make the workspace feel private, disciplined, and built for repeated use. The interface presents learning activity as an evidence trail that should always resolve into a grounded next action. First run extends that same desk into a guided handoff from mission to capture to evidence; it does not introduce a separate setup-wizard world.

Expression stays measured: crimson marks action and active state, while gold and copper identify focus, provenance, progress, and skill evidence. Structure carries most of the hierarchy; cards are reserved for repeated records or contained tools. The system explicitly rejects generic stat-card dashboards, purple-gradient AI styling, decorative blobs, and school-portal theatrics.

**Key Characteristics:**

- Dark graphite shell divided by precise hairline seams.
- Dense, calm record views with one obvious next action.
- A guided learning-desk handoff that previews the working system before entry.
- Crimson action balanced by sparse gold and copper evidence cues.
- An embedded, evidence-aware assistant that belongs to the workspace.
- Local fonts and restrained motion for a dependable offline product.

## Colors

The palette is a warm near-black neutral stack with one urgent action voice and two deliberately scarce evidence metals.

### Primary

- **Signal Crimson:** Primary creation, send, progress, and active-navigation state; use as a decisive mark rather than a surface flood.
- **Deep Crimson:** Pressed primary controls and darker danger-adjacent action states.

### Secondary

- **Evidence Gold:** Focus outlines, verified status, assistant identity, and high-value evidence.

### Tertiary

- **Archive Copper:** Source, summary, and secondary evidence distinctions that should not compete with action.
- **Verified Green:** Success confirmations and local-safety checks only.

### Neutral

- **Graphite Page:** The continuous application ground.
- **Sidebar Graphite:** A subtle shell distinction for persistent navigation.
- **Raised Graphite:** Search, menus, and restrained grouped surfaces.
- **Record Graphite:** Cards, fields, and message containers.
- **Overlay Graphite:** Higher controls and utility surfaces.
- **Primary Ink:** Headlines and critical values.
- **Muted Ink:** Explanatory copy and secondary actions.
- **Dim Ink:** Metadata, helper text, and low-emphasis labels.
- **Structural Seam / Soft Seam:** Strong and quiet dividers that establish hierarchy without card proliferation.

**The Scarce Signal Rule.** A region gets at most one crimson action voice and one metal evidence voice; rarity preserves meaning.

**The Semantic Metal Rule.** Gold and copper communicate focus or evidence, never ambient decoration.

## Typography

**Display Font:** Saira (bundled variable font, sans-serif fallback)

**Body Font:** Saira (bundled variable font, sans-serif fallback)

**Label Font:** Orbitron (bundled variable font, sans-serif fallback)
**Numeric Font:** Turret Road (bundled regular and bold weights, sans-serif fallback)

**Character:** Saira keeps sustained reading plain and approachable. Orbitron adds a disciplined technical accent to navigation and commands, while Turret Road makes measurable progress and evidence instantly recognizable.

### Hierarchy

- **Display:** Used only for the large first-run learning statement and other rare identity moments; tight, large, and human rather than ornamental.
- **Headline:** Daily greeting and major empty-state moments.
- **Title:** Uppercase workspace titles and brand marks.
- **Body:** Explanations, records, forms, and assistant messages; compact sizes rely on generous line height.
- **Label:** Uppercase navigation groups, badges, field context, and button text.
- **Numeric:** Progress percentages and evidence ledger values.

**The Readability First Rule.** Paragraphs and form content stay in Saira; Orbitron never becomes a body face.

**The Measurable Evidence Rule.** Turret Road is reserved for numbers that represent progress, status, or stored evidence.

## Layout

The desktop shell is a full-height three-part workspace: a fixed 216px navigation rail, a scrollable central canvas, and a 340px assistant rail beneath a 78px header. Main pages center within a 1180px maximum and use 32px padding. The home view places a prioritized recommendation ledger between the featured next action and a 1.55:0.75 activity/evidence split; record collections rely on ruled rows, while knowledge notes alone use a two-column card grid.

External Work extends this layout with the **Return Queue**: a travel-document and gate-board-inspired ledger where uncaptured browser handoffs remain visually stable and actionable above the learning-site directory. Open/captured status, destination identity, related path, and the next action survive responsive collapse. Captured sessions form a quieter evidence ledger beneath the directory instead of becoming another dashboard-card grid.

First run uses the **Learning Desk Handoff** composition: a full-height story plane explains Mission → Capture → Evidence, while a raised decision plane pairs the demo/personal choice with a deliberately non-interactive miniature of the populated desk. The two principal planes remain side by side through compact laptop widths; at 1040px their internal spacing and type contract, and at 760px the story, choice, and preview stack into one readable flow. Inside the active workspace, the four-step Start Here route is a ruled horizontal sequence on desktop and a compact vertical sequence on small screens.

Spacing follows the bundled 4px rhythm, with 24–32px page gutters and compact 5–18px internal gaps. At 1220px the assistant narrows to 310px, the navigation rail to 200px, and page padding to 26px. At 1040px navigation becomes a 230px off-canvas drawer and the assistant rail is removed; the dedicated Assistant view remains the access path. At 760px the header contracts to 70px, primary button text hides where icons remain, multi-column content stacks, search spans the canvas, record metadata wraps, and forms become single-column. The 320px minimum width remains usable.

**The Workspace First Rule.** Preserve persistent orientation and a visible primary add action before adding secondary summaries.

## Elevation & Depth

The system is flat by default. Page, navigation, workspace, and assistant planes separate through tone and hairline seams. Shadows appear only when hierarchy changes: menus float, dialogs interrupt, cards need slight containment, or primary actions need a restrained response cue.

### Shadow Vocabulary

- **Crimson Action Glow:** A low, warm shadow beneath the primary button; it reinforces action without looking luminous.
- **Record Lift:** A faint broad shadow on note cards and the next-action feature.
- **Floating Menu:** A deeper shadow for quick-add menus above the shell.
- **Modal Authority:** The strongest shadow, paired with a blurred dark scrim for editor and confirmation dialogs.
- **Desk Preview Lift:** A broad dark shadow reserved for the onboarding miniature, separating the preview from the raised decision plane without making it look interactive.

**The Flat-by-Default Rule.** Static hierarchy comes from tonal planes and seams; elevation is reserved for containment or temporary state.

## Shapes

Controls use compact, gently rounded corners; cards and panels use broader corners; tags, progress tracks, avatars, and status dots are fully pill or circular. Numbered learning-loop and walkthrough markers use precise circles connected or divided by hairline seams. Hairline borders are structural and warm-neutral. Asymmetric assistant message corners identify speaker direction without inventing a separate palette. Dialogs use the largest radius, while record lists stay mostly unboxed.

**The No Nested Cards Rule.** A contained card may hold rows or fields, but never another decorative card shell.

## Components

### Buttons

- **Shape:** Compact control radius, 40px minimum height, uppercase tracked Orbitron label.
- **Primary:** Signal Crimson with white text and a restrained warm shadow; hover brightens, active deepens.
- **Secondary / Ghost:** Raised graphite with a seam border, or transparent with muted text; both become brighter on hover.
- **Danger:** Dark crimson fill and border, reserved for the explicit permanent-delete confirmation.
- **Focus:** A 2px Evidence Gold outline with 2px offset; no press scaling.

### Chips

- **Style:** Tiny uppercase Orbitron labels with pill geometry and a hairline border.
- **State:** Crimson means active/in progress, gold means verified/earned/provider-ready, copper means review/summary, and neutral means ordinary metadata.

### Cards / Containers

- **Record rows:** The default collection treatment is an open row between seams, not a card.
- **Knowledge cards:** Broad card corners, Record Graphite surface, subtle border, and 21px padding.
- **Feature panels:** The next action uses a dark crimson tonal field; evidence and assistant panels use graphite plus metal cues.
- **Hover:** Border or text contrast increases; containers do not jump or scale.

### Inputs / Fields

- **Style:** Record Graphite fields with compact control corners, a quiet border, 42px single-line height, and Saira text.
- **Focus:** Border shifts to Evidence Gold with the global visible outline retained for keyboard navigation.
- **Error / Disabled:** Destructive meaning uses crimson; the assistant send control becomes subdued graphite when unavailable.

### Navigation

Persistent desktop navigation uses predictable icon-and-label rows. The active item gains a subtle raised background, white copy, and a thin crimson edge marker; hover changes tone without moving the row. Below 1040px the rail becomes an off-canvas drawer with a dark scrim and explicit close control.

### Guided Onboarding

The first-run surface is a handoff between two states of the same private learning desk. The story plane uses one large Saira statement, compact Orbitron context, and a vertical numbered learning loop. The decision plane gives the synthetic demo the single crimson action while personal setup remains a full-width secondary action; local-only assurance sits directly beside the choice. The desk miniature is a semantic preview, not an embedded or interactive replica, and uses the ordinary mission, progress, and evidence grammar of the working workspace.

### Demo Boundary and Route Walkthrough

Demo state remains visible after entry through a narrow gold-outlined `Demo Mode` pill in navigation and a plain gold-seamed banner on Today. Gold communicates boundary and provenance here, not success or celebration. The Start Here walkthrough is a dismissible, replayable set of real route buttons with circular numeric or completed markers; it stays in the document flow and never becomes a tooltip tour, spotlight overlay, or blocking wizard.

### Workspace Lifecycle Controls

Lifecycle actions live in the ruled Settings workspace with the current personal/demo state written first. Demo loading is secondary, walkthrough replay is ghosted utility, and reset is the sole danger voice. Replacement, demo clearing, and full reset use the existing modal-authority surface and require the exact visible phrase before the destructive control enables. Consequences—including what happens to local records, live mode, provider consent, and the separately stored provider key—remain visible in plain language before confirmation.

### Release Support and Diagnostics

Release identity and issue support remain inside the existing ruled Settings workspace. Version/build, architecture, and assistant mode use the same compact storage ledger. The diagnostic action is secondary and plain: its adjacent copy names the allowlisted metadata and the private fields excluded before the user copies anything. Success or failure uses the established inline status treatment. There is no report modal, cloud destination, telemetry state, or new visual subsystem.

### Assistant Panel

The assistant is a first-class workspace rail, not a pasted chat widget. A gold orbit, an explicit Offline Local Mode / Provider Ready / Provider Error status, and a horizontal context strip establish what it can see and whether data can leave the device. Assistant messages use neutral graphite; user messages use a restrained crimson tint and mirrored corner shape. Six suggested prompts expose the supported student decisions. The composer states whether guidance is local or live and preserves the evidence caveat; loading is communicated through a small gold-shifting typing indicator and an `aria-live` message region.

Provider configuration belongs in the ruled Settings workspace. The local-only switch is on by default, the key field is never repopulated, and OS-backed storage state is written plainly. Before the first live request, a modal authority surface shows the exact destination, model, byte count, and bounded record excerpts. Record previews remain open ruled rows inside the dialog rather than nested cards; gold identifies the untrusted-data boundary and crimson remains reserved for the final send action.

### External Work

The external-work surface begins with one plain promise—leave the app, keep the evidence—followed by utility import/export actions and a single crimson add action. The Return Queue uses ruled gate-board rows, a Turret Road open count, and persistent status chips; an empty queue communicates closure rather than failure. Learning sites use destination-first rows with a compact category badge, optional browser-login reminder, path association, and one dominant OS-browser action. Capture is a large modal workflow segmented into session record, returned knowledge, and evidence/skills. Its final untrusted-content boundary remains visible above the completion action. File references are described as references, never uploads.

### Dialogs, Toasts, and Empty States

Editor dialogs sit on a blurred near-black scrim, preserve labelled dialog semantics, and group actions in the footer. Permanent deletion receives a distinct alert dialog and explicit danger action. Toasts use Verified Green and enter from below. Empty and no-result states provide one concrete recovery action instead of decorative illustration.

### Interaction & Motion

Hover and focus changes run at 140ms; page, drawer, toast, and dialog entrances use the 260ms expressive easing. Motion uses opacity, short translation, and light blur only—never bounce or shrink-on-press. `prefers-reduced-motion` collapses animations and transitions to effectively instantaneous behavior.

## Do's and Don'ts

### Do:

- **Do** start each workspace with the next useful learning action and keep its evidence nearby.
- **Do** use ruled rows for collections and reserve cards for repeatable knowledge records or contained tools.
- **Do** preserve visible keyboard focus, labelled controls, dialog semantics, progress semantics, and readable contrast.
- **Do** keep assistant context, deterministic local status, and verification guidance visible.
- **Do** keep synthetic demo state visibly labelled at entry, in navigation, on Today, and beside lifecycle controls.
- **Do** place typed confirmation and precise data consequences together before workspace replacement, clearing, or reset.
- **Do** keep the local bundled type hierarchy: Saira for reading, Orbitron for terse labels, Turret Road for evidence numbers.

### Don't:

- **Don't** convert the home view into a generic grid of stat cards.
- **Don't** flood a region with crimson or use gold/copper as ambient decoration.
- **Don't** use purple AI gradients, decorative blobs, orbs, oversized marketing heroes, or school-portal styling.
- **Don't** turn onboarding or the route walkthrough into wizard chrome, tooltip overlays, or a disconnected tutorial.
- **Don't** nest cards, animate with bounce, or shrink controls on press.
- **Don't** make the assistant appear authoritative without showing its context, offline/local boundary, and evidence caveat.
