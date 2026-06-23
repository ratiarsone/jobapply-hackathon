---
name: tailor-resume
description: Select and order the master entries most relevant to a job description and produce a tailored-resume selection. Use whenever the user wants a resume tailored to a posting, asks which experience to feature for a JD, or after triage-score has picked a role to pursue. Runs second in the apply pipeline, before resume-render. It selects from the master by id and never writes free-text claims. If the JD wants a skill the master lacks, it flags that instead of inventing a line.
---

# Tailor resume

Input: the chosen JD, the prose master at `MASTER_PATH`, and the formatting guide at `FORMATTING_GUIDE_PATH`.
Output: a tailored-resume text draft. The output is a full text CV built strictly by following the formatting guide and using verbatim claims from the prose master. This is the mechanism that makes fabrication impossible: you are structurally bound to only use facts and phrases that already exist in the master.

Draft tier. It produces a text draft for human review through the rest of the pipeline. It does not render and does not submit.

## What it actually does
1. Read the JD's core work. Separate the real requirements from boilerplate.
2. Walk the prose master at `MASTER_PATH`. For each requirement, find the master entries that already carry defensible evidence for it.
3. Draft the text CV following `FORMATTING_GUIDE_PATH`. For each line, copy the master's wording verbatim.
4. Record relevant entries you deliberately left off, with a reason. Do not drop them silently.
5. Compose the profile sentence from master facts and the locked profile rules only. The years clause never attaches AI to the 15-plus-year span.

## The master gap, the important case
If the JD wants something the human can probably do but the master has no defensible entry for (a specific framework, a metric, a system), do not write a line for it. Flag it: name the gap, and report it to the human to add to the master first, with the real evidence, before it can appear on any resume. This is the non-negotiable working as designed. A resume line exists only after the fact exists in the master.

## Lane awareness
Surface the strong lane the master supports: LLM and agentic engineering, orchestration, voice (SAINA, Boréal, the Surrey audio specialty). Do not stretch the master toward classical ML it does not carry. If the JD is mostly classical ML, the better move is often to say so to the human at triage, not to tailor hard against a weak lane.

## Procedure
1. Confirm the target posting id and load the prose master from `MASTER_PATH`.
2. Build the text draft: match JD requirements to master facts, assemble following the formatting guide.
3. Emit the text CV. Hand off to resume-render, which runs `resolve.mjs` to lint the text and enforce the invariants before anything renders.

## Do not
- Write a claim, skill, title, or metric that is not verbatim in the prose master. Flag the gap instead.
- Attach AI to the years clause in the profile sentence.
- Inflate claims beyond what the master text supports.
- Render or submit. Stop at the text draft.
