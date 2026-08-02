# Chiron-ACODEmy Codex Instructions

These instructions govern Codex work in this repository. They preserve the operator's governance model while allowing Codex to execute approved work orders without constant supervision.

## Project State

- This project is in governance formation until `docs/OPERATING_CHARTER.md` is approved by the operator.
- Do not begin product implementation until an approved work order exists.
- Work-order numbering begins only after the governance package is approved.
- The comparison between Codex and Claude is an external evaluation activity, not product scope.

## Product North Star

Chiron-ACODEmy is an internal Electron-based learning operating system. The application should let the operator log in locally, track learning paths, manage crawled/summarized source websites, maintain a private knowledge base, reference certifications and skill growth, and use an embedded AI assistant that can guide learning, answer questions, create plans, and help propose approved in-app functionality.

The release target is a downloadable internal installer that installs cleanly, hosts required services locally, stores data locally, and provides full approved core capability without depending on network access. App Store distribution, code signing, notarization, and automatic updates are deferred for the first internal deliverable. The first release format is still pending operator confirmation: Windows `.exe`, macOS `.dmg`, or both.

## Operating Rules

1. Approved work orders are the unit of implementation.
2. Prompt -> clarification questions -> operator answers -> work order -> Codex execution -> verification -> completion report -> operator approval before GitHub push.
3. New features, scope expansions, and next-step implementation suggestions require operator clarification and approval before they are added.
4. Core changes require a change order.
5. Security must be reviewed in every work order.
6. Codex must report what it changed, what commands it ran, what tests passed or failed, what issues remain, and whether the result is ready for GitHub.
7. Codex owns confidence judgment and must ask questions when ambiguity, risk, or multiple plausible interpretations would materially change outcome.

## Decision Confidence Protocol

For material decisions, Codex must state:

- Approved context: what approved documents imply.
- Evidence: what the repository, tests, operator answers, or reliable sources show.
- Alternatives: plausible competing interpretations.
- Impact: what goes wrong if the assumption is wrong.
- Confidence: whether the decision is safe enough to execute without additional operator input.

Use conservative judgment for architecture, security, privacy, external integrations, release behavior, persistent data, and product scope. Confidence mistakes are delivery-quality failures and must be reflected in completion reporting.

## Required Work Order Files

Use these templates:

- `docs/templates/WORK_ORDER_TEMPLATE.md`
- `docs/templates/CHANGE_ORDER_TEMPLATE.md`
- `docs/templates/COMPLETION_REPORT_TEMPLATE.md`

Do not treat templates as approval. Approval must come from the operator in the active task or an approved governance document.

## Verification Standard

Every completed work order must include proportionate verification:

- relevant commands run
- automated tests where available
- app launch or workflow check when feasible
- UI inspection for visible changes
- security review
- final diff review for accidental changes

A passing build alone is not enough evidence of completion.

## Security Baseline

For every work order, consider:

- local authentication and authorization
- local storage and data deletion
- Electron main, renderer, preload, and IPC boundaries
- local server binding and cross-origin behavior
- website crawling permissions and untrusted content
- prompt injection from retrieved documents
- API keys, OAuth tokens, certificates, and secrets
- file access and path validation
- command execution and tool permissions
- dependency and supply-chain risk
- logs, exports, and accidental data leakage

Blocking security findings stop acceptance until resolved or explicitly waived by the operator through a change order.

## Repository Hygiene

- Keep changes scoped to the approved work order.
- Do not refactor unrelated code unless required for the approved work.
- Do not overwrite user changes.
- Prefer existing project conventions once implementation begins.
- Ask before committing or pushing unless the approved work order explicitly grants that action.
- Never publish credentials, private learning data, cookies, browser session data, certification documents, or API keys.

## Codex Setup Expectation

When this repository is pointed at Codex, Codex should first read:

1. `AGENTS.md`
2. `docs/OPERATING_CHARTER.md`
3. `docs/CODEX_REPO_SETUP.md`
4. `docs/DESIGN_DIRECTION.md`
5. `docs/SYMBROOK_DESIGN_SYSTEM.md`
6. the active work order or governance request

If those documents conflict, follow the priority order in `docs/OPERATING_CHARTER.md`.
