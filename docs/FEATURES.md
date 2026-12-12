# Features

[← Back to the README](../README.md)

The complete feature list as of v0.1.0 (the last internal build, 2026).

## v0.1.0 feature set

The current MVP includes:

- local profile and workspace-entry shell
- guided real-workspace intake with bulk paste, editable review, duplicate detection, and explicit keep/merge/replace choices
- bounded local Markdown, TXT, JSON, and CSV intake with no required network or AI parsing
- local knowledge ingestion for PDF, TXT, Markdown, pasted course/web content, and certification images with review-before-save
- private app-controlled copies of approved imported files, searchable metadata, path/certification/skill links, and explicit deletion
- create, edit, view, and delete flows for learning paths, sources, knowledge records, and certifications
- atomic JSON persistence under Electron's per-user application-data directory
- local context-aware assistant for next work, study planning, skills, sources, gaps, progress, and evidence-cited answers from ingested records
- optional OpenAI-compatible live assistant with explicit opt-in, first-request context review, and deterministic fallback
- external learning-site directory, OS-browser punch-out, return queue, and structured result capture
- captured sessions materialize into path progress, sources, knowledge, skill evidence, and assistant guidance
- dedicated external-work JSON import/export with absolute local file paths removed
- OS-backed encrypted provider-key storage in the Electron main process
- Today recommendations derived from learning progress, source provenance, knowledge links, and skill evidence
- dark-first Symbrook interface with bundled offline fonts
- ad-hoc-signed Apple silicon macOS `.dmg` packaging for private internal testing

Live provider mode is disabled by default and requires a user-supplied key plus explicit context approval. No crawler, Coursera integration, cloud sync, autonomous tools, updater, Developer ID signing, or notarization is enabled.
