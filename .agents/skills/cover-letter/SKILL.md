---
name: cover-letter
description: Draft a cover letter for a posting from the vetted resume, the JD, and the master. Use when the user asks for a cover letter for a specific role, or after the resume is vetted at gate 2. It draws only on master facts, matches the plain house style, and produces a draft for the human to send. Phase 2.
---

# Cover letter

Build status: queued for Phase 2. Write the eval cases (two positive triggers, one negative, plus output cases for tone and master-only sourcing) before filling out this body. Until then, drafting a cover letter by hand is the fallback, so the build never holds up an application.

Input: the vetted resume, the JD, `data/master-repo.yaml`.
Output: a cover-letter draft. Draft tier. The human sends it.

## Shape
Lead with the strongest credential the master carries for this domain, stated at master strength. Three short paragraphs: why this role, the one or two proof points that match the JD, a close. No restating the resume line by line.

## Style
Plain and direct, house style. Build brief context, make the point, move on. No em dashes. No banned words. Vary sentence length. No pre-conceding.

## Do not
- State anything not in the master.
- Pad to fill a page. A tight three paragraphs beats a full page of filler.
- Send. The human sends.
