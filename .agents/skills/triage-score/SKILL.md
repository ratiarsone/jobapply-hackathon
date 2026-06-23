---
name: triage-score
description: Score parsed job postings mechanically against the user's search criteria and career, and recommend an action per job (apply, consider, skip). Use whenever the user has new job-alert emails, asks what they should apply to, pastes a posting, or wants postings triaged, scored, or filtered. Reads the search criteria from SEARCH_CRITERIA_PATH and the master from MASTER_PATH. The agent produces the apply set; the human can override. Runs first in the apply pipeline. Read-only: it never tailors, drafts, or submits.
---

# Triage and score

Input: parsed postings (one object each, per `specs/contracts/posting.contract.yaml`), the user's search criteria at `SEARCH_CRITERIA_PATH`, and the user's master at `MASTER_PATH` for career and lane evidence.
Output: the full scored list. Each row is title, company, fit score 0 to 100, a recommended action (apply, consider, or skip), and a one-line why. Every job is shown, including skips. Nothing is dropped silently.

Read-only. This skill does not write resumes or touch forms.

## How scoring splits
Hard signals are deterministic, computed by `scripts/score.mjs`:
- The engine mechanically applies the arbitrary regex patterns, condition checks, and numeric modifiers defined in the `hard_rules` array of `SEARCH_CRITERIA_PATH`.
- It holds no inherent preferences for location, titles, startup size, or sectors. The weights exist solely in the user's criteria.
- Comp versus floor: below floor is a flag, not an auto-reject; missing comp is marked unknown, never invented.

The soft signal is the lane match, which you judge. Map the JD's core work to the `strong_lane` versus the `weak_lane` defined in the `soft_evaluation` block of the search criteria.

## The one-line why
Name the deciding factor, not a summary. Use the fields that significantly swayed the score (either via hard rules or the soft lane match).

## Procedure
1. Run `node scripts/score.mjs <postings.json>` for hard scores and the dedupe result. (It automatically reads SEARCH_CRITERIA_PATH from the environment).
2. For each surviving posting, judge the lane match against the `soft_evaluation` criteria and write the one-line why.
3. Combine into a 0 to 100 fit score, then set the recommended action: apply for strong fits, consider for borderline, skip for clear misses. Tune the thresholds to the criteria, not to a fixed cutoff.
4. Return the full list with recommended actions. The agent produces the apply set; it does not wait for the human to assemble one. The human reviews every job and can override any call before tailoring proceeds. This is gate 1.

## Do not
- Invent comp when the posting omits it. Mark it unknown.
- Hide skips or borderline jobs. Show every job so the human can override.
- Wait for the human to hand you the apply list. Recommend it yourself.
- Proceed to tailoring before the human has had the chance to adjust the recommendation.
