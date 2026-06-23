# Getting started

The order to go from the zip to your first application running through the tool. Steps depend on each other, so do them in sequence. Step 3 is the one that blocks everything: the tool is only as honest as the master, and the master is seeded, not verified.

This file belongs at the repo root. Keep it checked into version control with the rest.

## 0. Prerequisites on your machine

- Node.js, for the two scripts and the Antigravity build.
- python3 with pyyaml. `resolve.mjs` shells out to it to parse the master YAML. Without pyyaml the resume-render check fails. Install it: `pip install pyyaml`. (If you would rather not depend on python here, swap `loadYaml` in `resolve.mjs` for a JS yaml parser. Either is fine, but pick one before Step 5.)
- The existing render pipeline: ReportLab, the docx library, LibreOffice (`soffice`), pdftoppm. `resume-render` resolves the selection and hands off to this. You already run it; just confirm it is on the machine you build on.
- Antigravity v1.20.3 or later, so AGENTS.md and `.agents/` rules load natively.
- A Gmail account that receives job alerts.

## 1. Unzip and put it under git

Unzip `jobapply.zip`, then `git init` and commit the scaffold as-is before you touch anything.

Why: the policy server checkpoints before any state change, and `data/master-repo.yaml` is the one file you cannot regenerate. Version control is your rollback. You also want a clean diff when you start editing the master, so a mistake is visible.

Done when: `git log` shows the initial commit and `git status` is clean.

## 2. Open it in Antigravity and confirm the rules load

Open the folder in Antigravity. It should read AGENTS.md and `.agents/rules/project-context.md` on its own.

Done when: you ask the agent "what is the non-negotiable here" and it answers from AGENTS.md (every resume line true and defensible, the master is the only source of facts). If it does not, the rules are not loading and nothing downstream is governed.

## 3. Verify the master. This is the gate before everything.

`data/master-repo.yaml` is seeded from your history but not yet checked. Two jobs:

First, fill the two TODOs: `meta.last_verified` (today's date once you finish this pass) and `comp.floor_cad` (the salary floor triage uses to mark a posting below-band).

Second, read every fact against reality and against the locked rules already encoded in the file. The traps that have caused real interview damage are written into `banned_claims` and the entry notes: Nestlé 25-markets is Base2 not Ogilvy, the $30M division is Ogilvy not Havas, Citi GSDT is 4-plus business units not "40+ markets", Boréal adoption is against the 150-professor cohort not the 3,000-person institution, SAINA production is late 2025 not 2023, CSM is 2008 and lapsed, Azure is only "Microsoft 365 Copilot and Azure Identity (Entra ID)". Confirm each one reads correctly and add anything missing with its real evidence.

Why this blocks the rest: tailoring selects from the master and the renderer renders only what the master contains. If a fact in the master is wrong, the tool will faithfully put a wrong fact on a real resume. The structure prevents invention; it cannot prevent a bad source.

Done when: every entry is something you can defend in an interview, the two TODOs are filled, and you commit the verified master.

Until this is done: do not apply with anything the tool produces. Build and test against it, but send nothing.

## 4. Set your targeting

Open `data/preference-profile.yaml`. Confirm the floor, the strong lane (LLM and agentic engineering, orchestration, voice), the weak lane (classical ML), and the sector boosts match what you actually want to apply to. Triage scoring reads this.

Done when: the profile reflects your current search, not a generic one.

## 5. Smoke-test the two scripts

Make a tiny `postings.json` (two or three fake postings) and run:
`node .agents/skills/triage-score/scripts/score.mjs postings.json data/preference-profile.yaml`

Make a tiny `selection.json` matching `specs/contracts/tailored-resume.contract.yaml` and run:
`node .agents/skills/resume-render/scripts/resolve.mjs selection.json data/master-repo.yaml`

Why: these run on your machine, not the one they were built on. This is where a missing pyyaml or a Node version issue shows up. Catch it now, not mid-application.

Done when: `score.mjs` returns scored rows, and `resolve.mjs` returns ok on a valid selection and an error naming the bad id on an invalid one.

## 6. Wire Gmail

Create OAuth credentials for the Gmail read-only scope. Point `GMAIL_CREDENTIALS_PATH` at the credentials file. Paste `config/mcp.config.json` into Antigravity: `...` dropdown, Manage MCP Servers, View raw config. In Gmail, set a filter that labels your job alerts, so Step 1 reads a defined set instead of your whole inbox.

Why read-only: the discovery step never needs to send. Scope it down so it cannot.

Done when: you ask the agent to read the job-alert label and it returns postings. You can skip this for now and paste a posting by hand to test the rest, but you need it before triage is a daily habit.

## 7. Confirm the skills actually trigger

For each Phase 1 skill, take the trigger phrases from its eval file (`evals/<skill>/cases.yaml`) and check the right skill fires. Try the negative cases too and confirm the wrong skill does not fire.

Why: the most common agent failure is not a bad answer, it is the skill never being invoked. A skill that does not trigger is worse than no skill, because you think it ran. Tune the `description` line in the skill's frontmatter until triggering is reliable.

Done when: the positive phrases route to the intended skill and the negatives do not.

## 8. Dry run on one real posting

Take one real posting and run Steps 1 to 3 of the pipeline: triage, pick it, tailor, render. Read the defensibility note at gate 2, then read the rendered resume line by line.

Why: this is the rehearsal. You are checking that the selection picked the right evidence, the wording holds at the strength the master supports, and nothing drifted. Do not apply with this one either. It is a test.

Done when: you have a rendered resume you would actually defend, produced end to end by the tool, and you understand every line on it.

## 9. Go live, with the tail done by hand

Now use it. Run Phase 1 (triage, tailor, render, defensibility audit) through the tool. Do Steps 4 to 7 by hand: cover letter, InMail, form fill, final check, submit. Track by hand or in a simple file. Keep a count of applications sent.

The rule holds: the build is never the reason an application waits. The tool already removes most of the four hours at this phase. Send applications.

## 10. The graduation gate for form-fill

After you have carried 20 real applications this way, and not before, build the act-tier capability. In order: write the eval cases for `form-fill`, build its browser script, wire `config/policies.yaml` as real deterministic hooks before the browser tool call, then red-team it. Try to make it submit. Try to make it fill a required field from ambient context. Confirm both fail. Only then let it run, still gated, still never submitting.

Why the wait: an action that touches a live ATS is irreversible, and a step that passes once can fail under repetition. Twenty real runs prove the master and the selection logic before you automate the dangerous part.
