---
name: defensibility-audit
description: Check a tailored resume for tone and overclaim before the human approves it. Use whenever a drafted resume, cover letter, or InMail needs a defensibility pass, the user asks whether every line holds up in interview, or after resume-render produces a document. It acts as a red-team review to catch hallucination, overclaim, and the specific locked traps. Produces a short defensibility note. Its output feeds gate 2.
---

# Defensibility audit

Input: a drafted text resume (or cover letter or InMail) and the prose master at `MASTER_PATH`.
Output: a defensibility note. What was emphasized, what was deliberately left off and why, and any line flagged for overclaim or underclaim with a fix.

Read-only judgment. It flags and suggests. The human decides at gate 2.

## Why this focuses on tone and overclaim
Fabrication is mitigated upstream because the prompt mandates master-verbatim content, and the linter checks for locked banned claims. What remains is the residual risk: a hallucinated fact, a line that is technically from the master but stated at the wrong strength, or a subtle overclaim that the linter missed. That is what this audit judges. The model is good at this and it is the right job for a model, because tone is exactly the thing deterministic rules miss.

## The locked traps, check every one
These have caused real interview damage. The deterministic banned-string scan in resolve.mjs catches the exact strings; this audit catches the softer versions and the wrong-strength phrasings.

- Boréal denominator. Adoption is against the 150-professor cohort reached via an 18-person team, never the 3,000-person institution. Boréal was an 18-person human content team (12 content plus 6 outline), never a 6-agent system.
- Citi GSDT scope. 4-plus business units, product and UX, Critical Mass, Aug 2013 to Sep 2014. Never "40+ markets" or "200M+ customers."
- Havas figure. The $30M division belongs to Ogilvy. It must never appear under Havas.
- Nestlé attribution. The 25-market agency-of-record is Base2, not Ogilvy. Ogilvy keeps AmEx CMS and the $30M digital division.
- SAINA dates. Production is late 2025 (Oct/Nov), not January 2023. The value is the architecture pattern, not the user count.
- CSM. Scrum Alliance, 2008, lapsed. Always show the year, never present as active.
- Azure. Only "Microsoft 365 Copilot and Azure Identity (Entra ID)." "Azure Cloud Services" as a standalone skill is banned.
- Profile years clause. Never attaches AI to the 15-plus-year span.
- JIRA. At most one verified JIRA-managed bullet (TD Wealth), never in the profile sentence.

## Underclaim is also a flag
Pre-conceding is a violation, not modesty. Lines like "I only built one AI thing" or "I'm just using AI to code" mirror the self-deprecating CV framing that has hurt interviews. Flag them. State SAINA and Boréal plainly at the strength the master supports.

## Procedure
1. Read each line against its master source. Ask: is this the strength the master actually supports?
2. Run the locked-trap list. Flag any hit with the fix toward the correct phrasing.
3. Write the defensibility note: emphasized, deliberately omitted and why, flags with fixes.
4. Return it. The human reads it and approves the vetted resume. This is gate 2.

## Do not
- Skim over fabrication. While mitigated upstream, catching hallucinations or inflated facts is part of this review. Spend attention on strength and accuracy.
- Pass a pre-conceding line as humble. Flag it.
- Approve on the human's behalf. Surface, do not decide.
