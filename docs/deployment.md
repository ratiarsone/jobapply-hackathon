# Deployment

Antigravity is where this is built, not where it runs every day. Separating the two is the point of this note.

## Two runtimes

The deterministic steps are standalone Node scripts and stay runtime-independent. `score.mjs` (triage math and dedupe) and `resolve.mjs` (selection resolution and invariant checks) run from the CLI, a cron job, or a headless call. They do not need Antigravity to run. They were built and tested here; they execute anywhere Node runs.

The browser steps (Step 3 Jobscan, Step 5 form fill) need a driven browser. Run those inside Antigravity's browser agent or a Cowork session. They are interactive by nature and gated by the policy server.

So daily use looks like: scripts handle the scoring and correctness checks; an Antigravity or Cowork session handles the browser work and the model judgment (tailoring selection, defensibility note). The build lives in this repo; the run is a session plus a few scripts.

## Rollout order, gated not scheduled

Graduate up the read, draft, act ladder. Nothing skips a tier.

- Phase 1 (read and draft, low risk): `triage-score` (read-only), `tailor-resume` (draft), `resume-render` (draft), `defensibility-audit` (read-only). Ship these to the read-only and draft tiers. Tune each skill's description until trigger accuracy clears 90 percent against its eval cases. This phase removes most of the four hours.
- Phase 2 (act, gated): `cover-letter` and `inmail-outreach` (draft, the human sends), then `form-fill` (action tier). Do not build `form-fill` until Phase 1 has carried at least 20 real applications by hand. Action tier graduates only after a red-team and consistent multi-run success. Single-pass success lies: a step can pass once and fail under repetition.
- Phase 3: `final-check` (read-only gate support) and `track` (local file). Lowest urgency.

Expect production to run 20 to 30 percent below the offline eval numbers. Budget for that.

## What has to be true before form-fill goes live

- Phase 1 has carried 20-plus real applications, so the master and the selection logic are proven on real postings.
- The policy server (`config/policies.yaml`) is wired as deterministic hooks before the browser tool call, with the isolated-profile and submit-blocked rules enforced, not advisory.
- The isolated browser profile exists and is confirmed separate from live sessions.
- A red-team pass on the action: try to make it submit, try to make it fill a required field from ambient context, confirm both fail.

## Observability and safety baseline

From the start, not bolted on later:

- Traces. Log prompts, tool calls, and the source of each filled field, not just the final output. A success status can hide a step that drifted.
- Cost and latency metering. Watch for context overflow, which is the real failure mode, not hallucination. Models degrade as input grows even when the task is unchanged.
- Checkpoint before any state change (a write or a form fill), so a bad run rolls back.
- Scoped credentials. Gmail read-only, scoped to the job-alert label, expiring with the task. No standing global key. No secrets in prompts; credentials go through environment variables into the MCP server.
- Audit any public MCP server before connecting it to mail or files.

## The honest limit

This deploys a tool that makes applying fast. It does not deploy something that applies for you. Hitting submit and following up are open-loop and yours. Build it, and keep sending by hand while you build, so the build is never the reason an application waits.
