# Project context (always-on rule)

Living map of the project. Antigravity keeps this current as the build evolves. For rules and conventions, see `@/AGENTS.md`.

## Governing principle: spec-driven

This is a spec-driven project. `specs/` is the source of truth for the tool; the code is a regenerable build output that should rebuild from the spec in any language. The spec stays pristine and current, updated with every decision in the same turn, before or alongside the code. Everything else here is a constraint the spec encodes. The prose master is the source of truth for CV facts; the spec is the source of truth for behavior.

## Source of truth

This is a multi-user tool. The source of facts is the running user's own master at `MASTER_PATH`, plus `master/CV_FORMATTING_PROMPT_v3.md` for structure. Both used verbatim.

- `master/template/master-template.md`: empty structure a new user fills.
- `master/sample/master-repo.sample.txt`: fictional candidate, the public default and demo data.
- `master/local/`: a real master, gitignored, private.
- `data/preference-profile.sample.yaml`: public sample targeting. `data/local/preference-profile.yaml`: a real one, gitignored.

Privacy is by directory pattern: anything under `local/` or `secrets/` is gitignored, so every user's data is private and the public repo carries only template, sample, and methodology. `data/master-repo.yaml` is retired.

## Standing decisions

- Gate 1 is agent-led. triage-score scores every job and recommends apply, consider, or skip. The human sees all jobs and can override; the human does not assemble the apply list. Gates 2 and 3 unchanged.
- Spec-driven. `specs/` is the source of truth for behavior; code is regenerable from it. The spec is updated with every decision, in the same turn as the change, not only on request. The prose master is the source of truth for CV facts; the spec for behavior.

## What is built

- Spec layer: `specs/overview.md`, the two schemas, Gherkin scenarios for Steps 1 to 6, three contracts.
- Data: `data/master-repo.yaml` (seeded starter, needs human verification: `meta.last_verified` and `comp.floor_cad` are TODO), `data/preference-profile.yaml`.
- Skills, all nine written:
  - Phase 1, full bodies: `triage-score` (read-only, with `scripts/score.mjs`, tested), `tailor-resume` (draft), `resume-render` (deterministic, with `scripts/resolve.mjs`, tested), `defensibility-audit` (read-only, tone and locked-trap check).
  - Phase 2/3, routing skeletons with build-status gating: `cover-letter`, `inmail-outreach`, `form-fill`, `final-check`, `track`. Each says queued and names what to build first.
- Evals, written before each skill body per Decision 6: `triage-score`, `tailor-resume`, `defensibility-audit`, `resume-render`. Phase 2/3 skills get evals when their bodies are built.
- Harness: `config/mcp.config.json`, `config/policies.yaml`, `config/README.md`, `.agents/workflows/apply.md`.
- Deployment: `docs/deployment.md`, the two runtimes and the gated rollout.

## What is not built yet

- Scripts for Phase 2/3 skills (form-fill browser automation, track writer). Queued behind the 20-real-applications gate for form-fill.
- The policy server is specified in `config/policies.yaml` but must be wired as deterministic hooks before the browser tool call when Phase 2 starts.
- Eval cases for the five Phase 2/3 skills.

## Technology

Node.js + TypeScript. Existing document pipeline (ReportLab, docx, LibreOffice, pdftoppm, pypdf). Antigravity built-ins: browser agent (Steps 3, 5), web search (Step 4). MCP: Gmail (Step 1), Drive (optional Step 7).

## Data model

`master-repo.yaml` is the fact corpus, addressed by stable ids (`exp.r3ve`, `cred.saina`, ...). A tailored resume is a selection over those ids, never new prose. Locked accuracy rules and banned claims live in the master so they are enforced as data, not remembered each time.

## Build order

See `README.md`. Phase 1 is Steps 1 to 4. Do Steps 5 to 8 by hand until Phase 2 and 3 exist.
