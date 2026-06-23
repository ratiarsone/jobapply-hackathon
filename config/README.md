# config

Two files, both setup, neither loaded into the agent's context on every turn.

## mcp.config.json
The MCP servers this tool reaches. Paste into Antigravity: `...` dropdown, Manage MCP Servers, View raw config.

- `gmail`, read-only, Step 1 discovery. Scope the OAuth consent to readonly. Point `GMAIL_CREDENTIALS_PATH` at a credentials file, never inline the secret.
- `gdrive`, optional, Step 7 track. Off until Phase 3, and only if the tracker moves to Sheets. The default tracker is a local file.

Browsing (Step 3 Jobscan, Step 5 form fill) and web search (Step 4) use Antigravity built-ins. No MCP server for those.

Before connecting any public or community MCP server to mail or files, audit it like any dependency. A forged server can pose as a real tool and inject payloads.

## policies.yaml
The policy server from Decision 10. Every state-changing tool call is checked here first.

- Structural layer: deterministic rules by role and environment. Submit is blocked for everyone. Form fill requires an isolated profile. Fields resolve to a master id, the posting, or human input, never an invention. Writes stay in the project.
- Semantic layer: a cheap model checks for overclaim and for fabricated required fields, the cases rules cannot catch.
- Context hygiene: per-application values like `[[HIRING_MANAGER_EMAIL]]` stay placeholders until execution, so the agent cannot fill a missing field from whatever string is in context.
- Audit: an immutable trail ties every action to the gate that cleared it and the human who approved.

This file does not run by itself. It is the spec for the gate. In Antigravity the structural rules map to deterministic hooks before a tool call; the semantic check is a cheap-model pass on the drafted output before it is written or filled.
