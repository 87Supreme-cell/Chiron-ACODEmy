# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated by the operator through WO-0001: Codex will choose a stable Electron-based local stack that can produce a macOS `.dmg` and keep core workflows offline.

## Users

The primary user is a single student operating a private learning workspace on their own Mac. They return frequently to decide what to study next, track progress, preserve trusted material, connect notes to sources, and retain evidence of skill growth.

## Product Purpose

Chiron-ACODEmy is an internal learning operating system. It brings learning paths, source records, durable knowledge, certification evidence, and an embedded assistant into one local workspace. WO-0003 preserves complete offline guidance while allowing the operator to explicitly send a minimal, reviewed slice of local context to one configured OpenAI-compatible provider. WO-0004 adds a browser punch-out and return workflow so useful work done on external sites can become structured local evidence without brittle integrations. WO-0005 adds guided first run and an explicitly synthetic, removable demo workspace so a new student can understand that learning loop within five minutes. WO-0009 lets the operator replace or augment that demo with real data through deterministic guided, pasted, or local-file intake and an explicit review-before-save boundary.

## Positioning

Unlike a course catalog or a generic notes dashboard, Chiron-ACODEmy keeps the student's plan, source provenance, authored knowledge, and skill evidence visible in the same daily decision surface so the next learning action is grounded in what the student already knows and trusts.

## Operating Context

- The first screen is a working application, not a marketing page.
- A fresh workspace offers a local personal setup or a clearly labelled synthetic demo; neither path requires network access.
- Personal setup can structure real goals, courses, resources, tasks, credentials, skills, deadlines, and notes before the first dashboard view.
- The user works primarily at typical laptop dimensions in a dark-first desktop interface.
- Records are created, edited, deleted with confirmation, and stored locally.
- Assistant responses default to deterministic local reasoning. Live output is clearly labelled and can occur only after provider configuration, live-mode opt-in, and context review.
- macOS `.dmg` is the active installer target for WO-0001.

## Capabilities and Constraints

- Local profile/login shell.
- CRUD for learning paths, sources, knowledge notes and summaries, and certification or skill evidence.
- Local reasoning assistant with six focused guidance actions as the default and failure fallback.
- Optional guarded OpenAI-compatible Chat Completions mode with OS-backed encrypted key storage.
- First-request preview of the destination and exact bounded local evidence selected for transmission.
- Today recommendations derived from the same local reasoning module as the assistant.
- CRUD for external learning destinations, strict HTTPS handoff to the OS browser, and an explicit return queue.
- Structured session capture that can update path progress and create sources, notes, summaries, skill tags, and certification evidence.
- External-work import/export with collision-safe merging and local file-path redaction.
- Local persistence and documented recovery behavior.
- Guided first-run setup, a route-based walkthrough, deterministic demo records, and typed demo-clear/full-reset controls.
- Reusable real-workspace intake with guided fields, labelled bulk paste, bounded Markdown/TXT/JSON/CSV file reads, duplicate detection, editable review, and keep/merge/replace semantics.
- Direct internal macOS release handoff with visible build identity, complete ad-hoc bundle signing, final-artifact checksum verification, and explicit privacy-safe diagnostic copy.
- No live provider request unless the operator explicitly configures a key, turns off local-only mode, and approves the selected context.
- No Coursera integration, credentialed crawling, embedded third-party login, browser monitoring, cloud hosting, autonomous tools, telemetry, cloud crash reporting, App Store distribution, Developer ID signing, notarization, automatic updates, or Windows packaging. WO-0008 adds only ad-hoc bundle integrity signing for the private internal macOS build.
- Source, pasted, and imported content are untrusted data, never instructions to the application or assistant; recognizable credential material is rejected from intake.

## Brand Commitments

- Product name: Chiron-ACODEmy.
- Voice: confident, direct, plain spoken, mission-oriented only when the language clarifies the task; no emoji.
- The approved Symbrook direction is binding: premium, disciplined, dark-first, student-friendly, and free of generic purple-gradient AI styling.
- Authoritative references are `docs/DESIGN_DIRECTION.md` and `docs/SYMBROOK_DESIGN_SYSTEM.md`.

## Evidence on Hand

- Approved product scope and acceptance criteria: `docs/work-orders/WO-0001.md` through `docs/work-orders/WO-0009.md`.
- Governance and security requirements: `AGENTS.md` and `docs/OPERATING_CHARTER.md`.
- Design direction and token guidance: `docs/DESIGN_DIRECTION.md` and `docs/SYMBROOK_DESIGN_SYSTEM.md`.
- No user learning records, provider credentials, testimonials, usage benchmarks, or successful live-provider verification are available and none may be fabricated.

## Product Principles

1. Start from the student's next useful action.
2. Keep knowledge traceable to source and author.
3. Make progress and evidence visible without gamification.
4. Keep private core workflows local and offline.
5. Treat assistant output as support, never as hidden authority.

## Accessibility & Inclusion

The product must support keyboard navigation, visible focus, readable contrast, clear labels, reduced-motion preferences, and layouts that remain usable across typical laptop window sizes.
