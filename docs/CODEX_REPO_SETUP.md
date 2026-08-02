# Codex Repository Setup

**Status:** Draft for operator approval  
**Purpose:** Make the repository ready to connect to Codex after governance is approved.

## 1. Current Repository Readiness

Repository:

- GitHub repo: `87Supreme-cell/Chiron-ACODEmy`
- Default branch: `main`
- Visibility: private
- Connector access: verified through the GitHub connector

Codex-facing files to add:

- `AGENTS.md`
- `docs/OPERATING_CHARTER.md`
- `docs/CODEX_REPO_SETUP.md`
- `docs/DESIGN_DIRECTION.md`
- `docs/SYMBROOK_DESIGN_SYSTEM.md`
- `docs/templates/WORK_ORDER_TEMPLATE.md`
- `docs/templates/CHANGE_ORDER_TEMPLATE.md`
- `docs/templates/COMPLETION_REPORT_TEMPLATE.md`
- `docs/work-orders/WO-0001.md`

## 2. Required Setup Before Product Build

Before Codex begins implementation work:

1. Approve the operating charter.
2. Confirm the remaining release decisions.
3. Approve the running score method.
4. Confirm today's minimum deliverable scope.
5. Add the governance package to GitHub.
6. Open the GitHub repo in Codex as the project source.
7. Confirm Codex reads `AGENTS.md` and the approved charter before drafting the first work order.
8. Start implementation only from an approved work order.

## 3. Recommended Codex Surfaces

Use the smallest durable surface that matches the job:

- `AGENTS.md`: repository-wide operating rules, verification rules, security rules, and Codex behavior.
- `docs/OPERATING_CHARTER.md`: human-approved governance and authority model.
- `docs/templates/`: repeatable work-order and change-order forms.
- future `.codex/config.toml`: only if the repo needs durable project settings such as specific sandbox, MCP, hooks, or model defaults.
- future skills: only for repeated workflows that deserve reusable instructions, references, or scripts.
- connectors: private external data such as GitHub, Google Drive, Notion, Slack, Gmail, Calendar, or Coursera-related exports when authorized.
- automations: scheduled monitors or overnight checks after a specific monitor policy is approved.
- hooks: mechanical enforcement around commands, tests, security scans, or forbidden operations after implementation patterns are stable.

## 4. Do Not Add Yet Without Approval

The following are intentionally deferred:

- `.codex/config.toml`
- hooks
- automations
- model-routing implementation
- website crawler implementation
- Coursera integration implementation
- installer configuration
- code signing
- automatic updates
- external database or cloud hosting

Each item above can affect scope, security, privacy, cost, release behavior, or architecture. Add it only through an approved work order or change order.

For the first internal deliverable, App Store distribution, code signing, notarization, and automatic updates are deferred unless the operator explicitly changes that decision.

## 5. First Codex Session Checklist

When the repository is opened in Codex:

1. Ask Codex to read `AGENTS.md`.
2. Ask Codex to read `docs/OPERATING_CHARTER.md`.
3. Ask Codex to read `docs/DESIGN_DIRECTION.md`.
4. Ask Codex to read `docs/SYMBROOK_DESIGN_SYSTEM.md`.
5. Ask Codex to read `docs/work-orders/WO-0001.md`.
6. Ask Codex to summarize the approved governance rules and WO-0001 scope.
7. Begin WO-0001 implementation.

Suggested opening prompt:

```text
Read AGENTS.md, docs/OPERATING_CHARTER.md, docs/DESIGN_DIRECTION.md, docs/SYMBROOK_DESIGN_SYSTEM.md, and docs/work-orders/WO-0001.md first. We are in the Chiron-ACODEmy repo. Begin WO-0001 unless a required decision is truly blocked. If you need an installer target, use macOS .dmg for today's deliverable unless I say otherwise. Build the Electron MVP, verify it, produce a completion report, and ask permission before pushing.
```

## 6. Connector Readiness

Verified:

- GitHub connector can access `87Supreme-cell/Chiron-ACODEmy`.

Recommended later, only when needed:

- Google Drive or Notion for learning documents and exported certification records.
- Gmail or Outlook only if course/certification evidence is intentionally sourced from email.
- Calendar only if learning schedules or deadlines are in scope.
- Slack or Teams only if work tasks and learning objectives are sourced from team communication.
- Figma only if UI design files are created outside the repo.

Do not connect private sources just because they are available. Each connector should be justified by an approved data flow and security review.

## 7. Codex Readiness Definition

The repo is ready to point at Codex when:

- `AGENTS.md` exists at the repo root.
- governance docs exist under `docs/`.
- templates exist under `docs/templates/`.
- WO-0001 exists under `docs/work-orders/`.
- design direction exists under `docs/DESIGN_DIRECTION.md`.
- Symbrook design-system context exists under `docs/SYMBROOK_DESIGN_SYSTEM.md`.
- unresolved governance values are either approved or clearly marked as pending.
- the operator has approved adding the governance package to GitHub.
- Codex has access to the repo through GitHub connector or an authenticated local checkout.

At that point, the next Codex action should be governance confirmation, not implementation.
