# /apply

A saved workflow. Type `/apply` in Antigravity to run one application through the pipeline. The skills do the labour. The pipeline stops at three gates and waits for the human. It never runs past gate 3.

This is orchestration only. It passes pointers between steps (a selection file, a resolved document, the master), never raw model output as a message bus, per Decision 9. Each step is a skill; this file is the order and the stops.

## Phasing, read first
Only Steps 1 to 3 are built (Phase 1). Run those through the tool. Do Steps 4 to 7 by hand until Phase 2 and Phase 3 exist. The rule from the spec holds: the build is never the reason an application waits. Send applications by hand in the meantime.

## The run

1. Triage. Skill: `triage-score`. Input: new job-alert emails (Gmail, read-only) and `data/preference-profile.yaml`. Output: a ranked shortlist, each with a one-line why.
   --- GATE 1 (human): pick which jobs to pursue. The tool does not choose for you. ---

2. Tailor. Skill: `tailor-resume`. Input: the chosen JD and `data/master-repo.yaml`. Output: a selection over the master (ids, emphasis, order, excluded-with-reason). If the JD wants a skill the master lacks, the tool flags it here. Add it to the master with real evidence first, or proceed without it. No invented lines.

3. Render. Skill: `resume-render`. Input: the selection. It resolves every id and enforces the invariants (ids resolve, master-only content, two pages, no AI in the years clause, Company-first, no banned strings). If a check fails it stops and names the failure. Output: the resume document.

4. Defensibility. Skill: `defensibility-audit`. Input: the resolved resume and the master. It judges tone and overclaim and runs the locked-trap list. Output: a defensibility note (emphasized, omitted and why, flags with fixes).
   --- GATE 2 (human): read the note, approve the vetted resume. This is the resume you apply with. ---

   [Phase 1 ends here. Below is built in Phase 2 and Phase 3. Do it by hand until then.]

5. Outreach. Skills: `cover-letter`, then `inmail-outreach`. Input: the vetted resume, the JD, the master, web lookup for the hiring manager one level up. Output: a cover-letter draft, an InMail draft (subject `Applied for [Exact Role Title]`, two to three sentences, close with the flag line, no meeting ask), and the same-day blank-connection-request reminder. Drafts only. The human sends.

6. Form fill. Skill: `form-fill`. Runs under `config/policies.yaml`: isolated browser profile, every field sourced from a master id or the posting or human input, required-but-unsourced fields surfaced not invented, submit blocked. Output: a filled, unsubmitted form.

7. Final check and submit. Skill: `final-check`. Input: the filled form and the vetted resume. Output: a go/no-go report (fields match the vetted resume, no errors, no leaked client name, nothing overclaimed).
   --- GATE 3 (human): review and click submit. No autonomous submission, ever. ---

8. Track. Skill: `track`. Input: the submitted application's details. Output: one row in the tracker (company, role, req id, date, status, resume version, defensibility note, contact, follow-up dates).

## What the pipeline does not do
It does not hit submit, and it does not follow up. Those stay the human's. The tool turns a four-hour application into a thirty-minute rep. It does not do the rep for you.
