# How Chiron was built: the AI build process (archived)

Chiron was built by an AI coding agent (OpenAI Codex) working under a governance process I set up and ran as
the operator. This folder keeps that process exactly as it was used. It is archived, not hidden.

## The process

Every feature went through the same loop:

1. **Prompt** from the operator.
2. **Clarification questions** from the agent; the operator answers.
3. **Work order** (`work-orders/`): scope, decisions, security review, acceptance criteria. Core changes needed
   a separate change order.
4. **Implementation** by the agent.
5. **Verification**: tests, an app launch, UI inspection, a security review, a final diff review.
6. **Completion report** (`outputs/`): what changed, what was run, what passed or failed, what remains.
7. **Operator approval** before anything was pushed to GitHub.

Eleven work orders (WO-0001 to WO-0011) took the project from an empty repository to the v0.1.0 feature set.

## What's here

| Path | What it is |
|---|---|
| [`OPERATING_CHARTER.md`](OPERATING_CHARTER.md) | The rules of engagement between operator and agent |
| [`AGENTS.md`](AGENTS.md) | The standing instructions the agent read at the start of every session |
| [`CODEX_REPO_SETUP.md`](CODEX_REPO_SETUP.md) | How the repository was prepared for the agent |
| [`templates/`](templates/) | Work order, change order and completion report templates |
| [`work-orders/`](work-orders/) | WO-0001 to WO-0011, as approved |
| [`outputs/`](outputs/) | The agent's completion reports, release notes and release manifests |
| [`impeccable/`](impeccable/) | Design-tool state and a mock used during the onboarding redesign (WO-0005) |

References inside these files to `87Supreme-cell/Chiron-ACODEmy` are the repository's previous home.

## The session start prompt

```text
Read AGENTS.md, docs/OPERATING_CHARTER.md, docs/DESIGN_DIRECTION.md, docs/SYMBROOK_DESIGN_SYSTEM.md, and docs/work-orders/WO-0001.md first. We are in the Chiron-ACODEmy repo. Begin WO-0001 unless a required decision is truly blocked. If you need an installer target, use macOS .dmg for today's deliverable unless I say otherwise. Build the Electron MVP, verify it, produce a completion report, and ask permission before pushing.
```

## Governance (as originally written)

This repo is governed by work orders and change orders. Implemented scope is recorded in `work-orders/WO-0001.md` through `work-orders/WO-0011.md`.
