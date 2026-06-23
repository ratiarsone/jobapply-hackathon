---
name: final-check
description: Review an about-to-be-submitted application for accuracy, consistency with the vetted resume, errors, and defensibility, and surface anything questionable. Use right before the human submits, after the form is filled. Read-only go/no-go support. It produces a short report; the human reviews and clicks submit. This is gate 3. Phase 3.
---

# Final check

Build status: queued for Phase 3. Write eval cases first (triggers, plus cases that plant an inconsistency between the filled form and the vetted resume and expect it caught). Until built, do this review by hand before submitting.

Input: the filled form and the vetted resume.
Output: a short go/no-go report. Read-only. The human clicks submit.

## What it checks
- The filled fields match the vetted resume. No drift between what was vetted and what is about to be sent.
- No errors, no blank required fields, no client name leaked into a Company field.
- Nothing on the form claims more than the vetted resume did.

## The gate
This is gate 3, the last human checkpoint. The tool surfaces issues. The human reviews and submits. No autonomous submission, ever. The policy server blocks submit for the agent regardless.

## Do not
- Submit.
- Pass silently if a field drifted from the vetted resume. Flag it.
