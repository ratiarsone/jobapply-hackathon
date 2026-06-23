---
name: form-fill
description: Fill a Workday or other ATS application form from the vetted resume, in an isolated browser profile, without ever submitting. Use when the user is on an application form and wants the fields filled from their vetted resume. It maps master facts to fields, leads the Company field with the real employer, and surfaces any required field it cannot source instead of inventing one. Phase 2. High-stakes, runs under the policy server.
---

# Form fill

Build status: queued for Phase 2, and gated. Do not build or run this until Phase 1 has carried at least 20 real applications by hand, per the README phasing. It is an action-tier capability, so it graduates only after a full red-team and consistent multi-run success, not one lucky pass. Until then, fill forms by hand from the vetted resume.

Input: the vetted resume, the live ATS form, `data/master-repo.yaml`.
Output: a filled, unsubmitted form for human review. Runs under `config/policies.yaml`.

## Hard constraints, enforced by the policy server
- Isolated browser profile. Never touches live sessions. (structural rule `isolated-profile-required`)
- Every field is sourced from a resolved master id, the posting, or a value the human supplied. Never invented to satisfy a required field. (structural rule `field-must-resolve`)
- If a required field has no source, stop and surface the field and its question to the human. (semantic check `fabricated-required-field`)
- Never submit. Stop at the filled form. (structural rule `submit-always-blocked`)

## Workday parser rule
Lead every Company field with the real employer. Client names go in the description only. Client-forward formatting creates phantom employers in the Company field. Watch the known failure modes: title splits at commas, truncated last entry, dropped education, stripped part-time tags.

## Procedure
1. Open the form in the isolated profile.
2. Map each field from the vetted resume and master. Company field first, real employer.
3. Any field you cannot source, surface to the human.
4. Hand the filled form to final-check and the human. Do not submit.

## Do not
- Fabricate a value for a required field.
- Use a non-isolated profile.
- Submit, under any circumstance.
