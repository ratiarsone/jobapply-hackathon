# Job-application assistant

A spec-driven build of the process in `Job Application Process: Steps and Automation Spec`. Built in Antigravity, following the agent-products reference. Target: one tailored application in ~30 minutes, defensible every line, the human in control at three gates.

## Read these first
- `AGENTS.md`: rules, the non-negotiable, the spectrum, the three gates.
- `specs/overview.md`: the system design.
- `data/master-repo.yaml`: the single source of facts. Verify it before you ship anything.

## Three things to settle before you go deep

### 1. Antigravity is where you build this. It is not where it runs every morning.
Building the repo in Antigravity and running the daily rep are different questions. The deterministic parts (score, resolve selection, render) are plain Node scripts; run them anywhere, including cron or the Antigravity CLI headless. The browser parts (Jobscan, form fill) need a browser agent, which is Antigravity's built-in or a Cowork session you trigger. Decide the runtime now. The original spec said Cowork; a repo in Antigravity is a defensible upgrade because the browser steps fit Antigravity's browser agent better than Cowork. Either way, keep the deterministic steps runtime-independent so your daily rep never depends on having an IDE open.

### 2. This is more than the original spec scoped, which is the trap the spec warned about.
The spec was explicit: lightweight Cowork automation, not a SAINA build, and the build must never be the reason an application waits. A full spec-driven repo with MCP, skills, evals, and a policy server is more than that. The rigor helps defensibility, but the discipline is to build only what earns. Phase 1 (below) is the only thing that has to exist before the tool pays off. Do not build the policy server or form-fill before Phase 1 has carried 20 real applications. The form-fill and policy files are in the scaffold because you asked for the full arc, not because you should build them next.

### 3. The defensibility audit was the wrong primary defense. Fixed.
The spec made a second model checking every line "the most important gate." A model judging defensibility after the fact will pass some bad lines and flag some fine ones. The stronger move is to make fabrication impossible by construction: `tailor-resume` selects master entries by id, `resume-render` renders only selected content, so a claim not in the master cannot reach the page. The model audit then judges only tone and overclaim, the residual risk. That is "shift intelligence left" applied correctly: the machine cannot do the wrong thing, instead of being asked to notice it did.

## Phasing
- Phase 1, most time saved at lowest risk: Steps 1 to 3 plus the render skill and the master repo. Build these first; everything reads from the master and the renderer. While Phase 1 runs, do forms and submit by hand.
- Phase 2: Steps 4 and 5, outreach drafts and the browser form fill.
- Phase 3: Steps 6 and 7, the final-check pass and the tracker.

## Build sequence (from the agent-products starting sequence, adapted)
1. Spec before code: `specs/` plus `AGENTS.md`. Done.
2. Safety baseline before touching anything real: isolated browser profile, scoped credentials, policy server in front of state-changing tools. Scaffolded in `config/policies.yaml`; wire it when you reach Phase 2.
3. Pick one repetitive workflow as the first skill. That is `triage-score`. Run the task by hand first, note where it fails, then tune.
4. Write three eval cases (two positive, one negative) before the skill body. Done for triage; do the same for each new skill.
5. Ship the skill at the read-only tier. Tune the description until trigger accuracy clears 90 percent.
6. Connect tools through existing MCP servers. Audit anything public. Credentials in env only.
7. Observability from the start: log browser actions and tool calls, checkpoint before any change.
8. Security enforcement in CI when you have CI: dependency scanning, no hardcoded secrets.
9. Derive acceptance criteria from your first message to the agent; score sessions on whether they converged; cluster your corrections to find gaps.
10. Graduate skills up the read, draft, act ladder only as evals justify it.
11. Add sub-agents or A2A only when one agent with skills hits a real limit. It will not, for a while.
