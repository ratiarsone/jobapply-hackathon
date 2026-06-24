# AGENTS.md

Cross-tool rules for this project. Antigravity reads this natively (v1.20.3+), as do Cursor and Claude Code. Antigravity also keeps a living project map at `.agents/rules/project-context.md`; this file holds the rules, that file holds the current state.

## What this is

A job-application assistant anyone can run. It cuts one tailored application from about four hours to about thirty minutes, so applying becomes a daily rep instead of a rare event. It is a tool the user runs on their own machine. It is not an autonomous applicant, and it is not a hosted service that collects anyone's data.

## How this is built: spec-driven (the governing principle)

This is a spec-driven project. The specification in `specs/` is the source of truth for the tool. The code is a regenerable build output: you should be able to delete the code and rebuild it, in any language, from the spec alone. The work is keeping the spec complete and correct. The code follows from it.

So the spec stays pristine and current at all times. Whenever a decision is made or refined, anywhere in the work, the spec changes first or in the same turn, before or alongside the code, and the code never drifts ahead of it: `specs/overview.md` for system design, the Gherkin scenarios for behavior, the contracts for data shapes. If a decision has no spec home, add one. This is continuous, not a task done only when asked.

One distinction keeps this clear. The spec is the source of truth for how the tool behaves. The prose master is a runtime input the tool consumes, the source of truth for CV facts. The spec governs the tool; the master governs the CV content. No conflict.

## What the spec encodes

Everything below is a requirement the spec must capture and the code must satisfy. These are constraints under the spec-driven principle, not separate authorities.

### Accuracy, the non-negotiable
Every line of every tailored resume must be true and defensible in interview. Facts come only from the running user's master at `MASTER_PATH` (private under `master/local/`; public default `master/sample/master-repo.sample.txt`); structure comes only from the formatting guide `master/CV_FORMATTING_PROMPT_v3.md`. Both are used verbatim. The tool may select, reorder, and tune wording only where the master authorizes it. It may never introduce a skill, title, metric, or claim that is not in the master. Inflated language causes interview collapses, so this outranks match score, keyword coverage, and speed. Read the master's Critical Accuracy Rules before every build; the defensibility audit and `resolve.mjs` enforce them. `data/master-repo.yaml` is retired, since a second master is the staleness trap the formatting guide warns about.

### The three human gates
The tool does the labour, including judging which jobs are worth applying to. The human keeps veto power at exactly three points. Gate 1: the agent scores every job against the user's targeting and career and recommends apply, consider, or skip; the human sees every job and can override; the human does not assemble the apply list, the agent produces it. Gate 2: the human approves the vetted resume after the defensibility audit. Gate 3: the human reviews and submits. Everything between gates is automated; nothing past gate 3 is. No autonomous submission, ever.

### Multi-user and person-agnostic
The tool reads whoever's master the user supplies and assumes no specific person. Master from `MASTER_PATH`, targeting from `SEARCH_CRITERIA_PATH`, structure from `FORMATTING_GUIDE_PATH`, all from `.env`, defaulting to the sample and the methodology. Nothing about one user is hardcoded.

### Privacy by pattern
A master holds contact details, comp targeting, named people, and candid notes. It must never enter git, a server, the public repo, a writeup, or an on-screen demo. Private data, including the IMAP App Password required for discovery, lives under `local/` and `secrets/` or `.env`, which are gitignored by directory pattern so the protection holds for any user. Gmail App Passwords grant full mailbox access; read-only safety is enforced entirely by the discovery script explicitly using IMAP EXAMINE mode and performing only read operations, NOT by the credential itself. Demos and the video use the sample master. No telemetry, no personal values in committed files. See `PRIVACY.md`.

## Where this sits on the build spectrum

Set once, per Decision 1 of the agent-products reference:

- Steps 1 to 4 (discovery, tailored draft, defensibility audit, outreach drafts): structured AI-assisted. Detailed prompts, the human reviews the critical path, which is the vetted resume.
- Steps 5 to 6 (form fill on a live ATS, submit): agentic-engineering rigor. Sandboxed browser profile, human sign-off before submit, because these touch real systems and the result is irreversible.

In Antigravity terms: build in Agent-assisted mode. Inside the running tool the browser steps are agent-driven but hard-gated.

## Stack and conventions

- Runtime: Node.js and TypeScript. Deterministic work (rendering, scoring math, dedupe, lint checks) lives in scripts under `.agents/skills/*/scripts/`, not in prompts. The scripts are regenerable from the spec like everything else.
- Resume rendering reuses the existing pipeline (ReportLab for PDF, the `docx` library for Word, LibreOffice for conversion, pdftoppm for visual verification). Two-page hard limit. The render skill resolves the build and lints it, then hands off to that pipeline.
- Paths: master at `MASTER_PATH`, targeting at `SEARCH_CRITERIA_PATH`, structure at `FORMATTING_GUIDE_PATH` (see What the spec encodes). The one retired artifact is the old YAML id-selection schema (`master-repo.schema.yaml` and the id-selection invariant in `tailored-resume.contract.yaml`), superseded by the prose master.
- ATS rule: Workday parsers break on client-forward formatting. Lead every Company field with the real employer; client names go in the description only. Known failure modes: title splits at commas, truncated last entry, dropped education, stripped part-time tags.

## Hard rules

- Never fabricate to satisfy a required form field. If a form demands something not in the master, surface it to the human.
- Never touch live browser sessions. Form fill runs in an isolated browser profile.
- Never submit. Stop at the filled, reviewed form.
- If a JD wants a skill the human has but the master lacks, flag it for the human to add to the master first, with the real evidence, before it can appear on a resume.

## Style, applies to all generated copy

Plain, direct prose. Build brief context, make the point, move on. No em dashes; use commas, periods, or parentheses. Vary sentence length. Lead with the mechanism, not the abstraction. No bullets that restate themselves in bold. Banned words: leverage, seamless, transform, revolutionize, navigate, pivot, optimize, spearhead, delve, landscape, foster, underscore, embrace, holistic, catalyst, cornerstone, paradigm, tapestry, beacon, avenue. When referring to Amazon's gen-AI voice assistant, write Alexa+ with the plus sign.
