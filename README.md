# Chiron-ACODEmy

**A local-first desktop workspace that turns scattered learning into a plan, a body of knowledge, and evidence
of skill: with an assistant that works from your own records, offline.**

![The Today view: one next action drawn from your learning paths, with the local assistant beside it](docs/screenshots/today.png)

<sub>Screenshots are from the Electron app running the built-in synthetic demo workspace ("Jordan" is not a real
person).</sub>

## The problem

Self-directed learning is scattered across courses, documentation sites, notes, PDFs and certificates. Nothing
connects what you studied to what you can prove, or to what you should do next. The AI study tools that try to
help mostly work by sending your notes to someone else's servers.

Chiron keeps the plan, the sources, the knowledge and the evidence in one workspace on your own machine. Its
assistant answers from those records and cites them. Live AI is optional, off by default, and shows you exactly
what would leave the device before anything does.

## What it does

- **Learning paths** with an outcome, progress, and one clear next action.
- **Sources and a knowledge base.** Import PDF, Markdown, text or pasted course material. Text is extracted
  locally, and nothing is saved until you've reviewed it.
- **Certifications and skill evidence**, linked to the paths and knowledge behind them.
- **External work.** Open a learning site in your own browser, then come back and capture what you did as
  structured evidence. No scraping, and no site passwords or cookies stored.
- **A local assistant** that plans and answers from your records, with citations. No network needed.
- **Optional live AI** with any OpenAI-compatible provider. The key is encrypted by the operating system's
  credential store, and a review screen lists every record that would be sent.
- **Guided setup** from pasted lists or local files, with duplicate detection and secret-shaped text rejected.

Full list: [Features](docs/FEATURES.md).

| First run | Review before anything leaves the device |
|---|---|
| ![Onboarding: load a synthetic demo or set up your own workspace](docs/screenshots/onboarding.png) | ![The context review: destination, model, size, and every record selected for sending](docs/screenshots/context-review.png) |

| Review before anything is saved |
|---|
| ![Intake review: staged records, a skipped duplicate and a rejected sensitive note](docs/screenshots/intake-review.png) |

## Privacy by design

| Chiron **does not** | How |
|---|---|
| Need an account or a network connection | Everything runs and stores locally; the assistant has a deterministic offline mode |
| Store your AI key in plain text | Encrypted through the OS credential service; the UI can set or remove it, never read it back |
| Send anything to an AI provider without showing you | First request shows destination, model, size and every selected record; cancel sends nothing |
| Store third-party passwords, cookies or sessions | Learning sites open in your own browser; only your own notes come back |
| Treat imported text as instructions | Stored content is passed to the model as inert evidence, never as commands |

Details: [Privacy and local data](docs/PRIVACY-AND-DATA.md).

## Status

**Version 0.1.0. Runs from source on macOS and Linux. No public download yet.**

- In 2026 it shipped privately as an Apple-silicon macOS build to internal testers
  ([archived process](docs/archive/internal-mac-release/)).
- **Verified on Linux (x86-64) on 2026-12-12:** the production build succeeds, 69 of 69 unit tests pass, and
  4 of 5 end-to-end tests pass against the real Electron window. The fifth expects `arm64` (Apple silicon)
  and needs to become architecture-aware.
- **Next:** Linux packages (`.deb`, `.rpm`, AppImage) and a public macOS build.
- **Known issue:** at some window sizes the Knowledge Base header collapses into a narrow column.

## Quick start

Requires [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install
npm run dev        # starts the app with live reload
```

Choose **Load demo workspace** for a five-minute tour, or **Set up my workspace** to start with your own data.
Leave **Local only** on to skip AI providers entirely.

Tests, production builds and the macOS installer: [Building, testing and packaging](docs/BUILDING.md).

## How it's built

Electron + React + TypeScript (Vite), with Vitest for unit tests and Playwright driving the real Electron
window end to end. The renderer has no direct file or network access: the main process owns storage, the
encrypted key, file intake and the provider connection, behind a narrow preload bridge.

Design: [Product](docs/PRODUCT.md) · [Design system](docs/DESIGN.md) · [Design direction](docs/DESIGN_DIRECTION.md)

## How this was made

Chiron was built by an AI coding agent (OpenAI Codex), directed by me through a written work-order process:
every feature started with clarifying questions, became a scoped work order with a security review, and ended
in a completion report I approved before anything was pushed. Eleven work orders took it from an empty
repository to v0.1.0.

That process is kept, unedited, in [`docs/archive/ai-build-process/`](docs/archive/ai-build-process/).
The project started in July 2026, and the archive shows how it was actually built.

## License

Not yet chosen. Until a license is added, all rights are reserved.
