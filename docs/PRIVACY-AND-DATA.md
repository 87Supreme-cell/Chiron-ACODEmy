# Privacy and local data

[← Back to the README](../README.md)

How Chiron stores data, handles the optional AI provider key, and treats imported content.

## Local data

The app displays its exact data-file path in Settings. Records are stored in a `workspace.json` file with user-only file permissions. The local profile shell is not password authentication or encryption; protection depends on the signed-in macOS user account.

Provider endpoint, model, mode, and context-consent settings are non-secret and persist in `workspace.json`. The API key is never stored there: Electron encrypts it through the operating system credential service and writes only encrypted bytes to a separate user-only file. The renderer can save or remove a key but cannot read it back. If OS-backed encryption is unavailable, the app refuses to store the key.

Live requests use the configured HTTPS `/v1/chat/completions` endpoint. Before the first request, Chiron shows the destination and every bounded local record selected for transmission. Provider failures, missing keys, invalid configuration, and local-only mode all use the deterministic assistant instead.

External Work stores directory records and session logs, never third-party passwords, cookies, browser sessions, or tokens. Learning sites open through the operating system's default browser after strict HTTPS validation. Referenced evidence files are not copied or read; local absolute paths remain device-local and are removed from external-work exports and imports. Captured notes, summaries, and links are untrusted evidence. A bounded excerpt can enter provider context only under the live-mode and context-consent controls above; file references are never included.

Workspace intake parses guided entries, pasted lists, and supported UTF-8 Markdown/TXT/JSON/CSV files entirely on the device. A review screen shows and permits edits to every staged record before save. Credential-free HTTPS validation, duplicate checks, strict structured-field allowlists, file size/type checks, and recognizable-secret rejection run before persistence. Do not paste passwords, cookies, tokens, private keys, or API keys; heuristic detection cannot prove that arbitrary prose contains no secret. Imported text remains untrusted data and can enter a live-provider request only through the existing bounded context preview and explicit approval.

Knowledge Base ingestion is a separate evidence workflow. Electron accepts only regular, non-symlink PDF, TXT, Markdown, PNG, JPEG, or WebP files up to 12 MB. Text and bounded PDF page content are extracted locally; certificate images retain metadata and require operator-authored evidence because OCR is not enabled. A staged file is copied into Chiron's owner-only `knowledge-files` directory under a generated name only after the review screen is approved. Workspace JSON stores the display name and opaque managed ID, never the source file's absolute path. Deleting the record deletes the managed copy; full reset clears all managed knowledge files. Recognizable secret-shaped content is blocked from new saves and excluded from assistant/provider retrieval. Provider mode receives only bounded excerpts visible in the explicit context preview, never file bytes, managed IDs, or filenames.
