# /apply

A saved workflow. Type `/apply` in Antigravity to run one application through the pipeline. The skills do the labour. The pipeline stops at three gates and waits for the human. It never runs past gate 3.

This is orchestration only. It passes pointers between steps (a selection file, a resolved document, the master), never raw model output as a message bus, per Decision 9. Each step is a skill; this file is the order and the stops.

## Phasing, read first
Only Steps 1 to 3 are built (Phase 1). Run those through the tool. Do Steps 4 to 7 by hand until Phase 2 and Phase 3 exist. The rule from the spec holds: the build is never the reason an application waits. Send applications by hand in the meantime.

## The run

1. Scan (Triage). Command: `jobapply scan`. Input: new job-alert emails (via IMAP) and `data/search-criteria.yaml`. Output: a ranked shortlist of roles, written to `data/local/ranked_list.md`.
   --- GATE 1 (human): pick which jobs to pursue. The tool does not choose for you. ---

2. Tailor. Command: `jobapply tailor <job-id>`. Input: the chosen JD and `MASTER_PATH`. Output: a raw markdown draft tailored to the role, written to `data/local/drafts/`.
   --- GATE 2 (human): review the raw draft before defensibility audit. ---

3. Audit (Defensibility). Command: `jobapply audit <draft-file>`. Input: the markdown draft and `MASTER_PATH`. It judges tone and overclaim and runs the locked-trap list. Output: a defensibility note (emphasized, omitted and why, flags with fixes).
   --- GATE 3 (human): read the note, apply the fixes, and use the final vetted resume to apply. ---

## Phase 2 & 3 (Unbuilt / Manual)

The following steps are conceptual or planned for future phases. For now, perform these by hand:

4. Render: Turn the markdown draft into a PDF/DOCX. (The `resume-render` skill is unbuilt in the CLI orchestration).
5. Outreach: Draft a cover letter and InMail outreach (`cover-letter`, `inmail-outreach`).
6. Form fill: Run an isolated browser profile to fill an ATS form. (`form-fill`).
7. Final check and submit: Go/no-go report before manual submission (`final-check`).
8. Track: Log the submitted application's details (`track`).

## What the pipeline does not do
It does not hit submit, and it does not follow up. Those stay the human's. The tool turns a four-hour application into a thirty-minute rep. It does not do the rep for you.

(Note: targeting used to use search-criteria but was updated)