# Spec: job-application assistant

The source of truth for the build, and the governing principle of the project. Code is disposable; this is not. You should be able to delete the code and regenerate it, in any language, from this spec and the files beside it. So this stays pristine and current: every decision lands here, before or alongside the code, never after. Narrative here, structured schemas in YAML beside it, behavior in Gherkin under `scenarios/`, component boundaries under `contracts/`.

## Goal
Turn applying from a four-hour task into a thirty-minute rep. The savings come almost entirely from two steps: tailoring (Step 2) and form filling (Step 5). Those are the slow manual parts today.

## What it does not solve
The tool makes applying fast. It does not make sending happen. Hitting submit and following up stay open-loop and human. Build the tool and keep applying by hand in the meantime, so the build never delays a single application.

## Components and the data that flows between them

```
job-alert emails ──▶ [discover] ──▶ posting stubs ──▶ [enrich] ──▶ full posting objects ──▶ [triage-score] ──▶ scored list + recommended action per job
                                                                                                                 │ GATE 1 (agent recommends apply/consider/skip; human can override)
                                                                                                                 ▼
                                                                              prose master (MASTER_PATH) ──▶ [tailor-resume] ──▶ tailored-resume text draft
                                                                                                                 │
                                                                                              [resume-render] (lints & formats) ──▶ PDF / Word
                                                                                                                 │
                                                                            [defensibility-audit] + Jobscan loop ──▶ vetted resume + note
                                                                                                                 │ GATE 2 (human approves)
                                                                                                                 ▼
                                                              [inmail-outreach] ──▶ cover letter, InMail, connection reminder
                                                                                                                 │
                                                                       [form-fill] (isolated browser) ──▶ filled form, not submitted
                                                                                                                 │
                                                                            [final-check] ──▶ go / no-go list
                                                                                                                 │ GATE 3 (human submits)
                                                                                                                 ▼
                                                                                  [track] ──▶ tracker row, feeds weekly planning
```

## Why the data model relies on a prose master
A tailored resume is generated as a text draft based strictly on verbatim claims from the prose master, rather than a YAML id-selection schema (which is now retired). The `resolve.mjs` script acts as a linter on this text to enforce parser-safe rules, dates, word counts, and check against the master's locked banned claims. Fabrication is checked structurally by the defensibility audit and the verbatim-only prompt constraint.

### The Sample Master (Fictional by Requirement)
The sample master at `master/sample/master-repo.sample.txt` is strictly fictional by requirement. It must never contain real personal data, actual employers, or specific accuracy rules from a real user's career. It serves exclusively for the public repo, tests, and demos. Real masters always remain completely private and gitignored under `master/local/`.

## Scoring Weights and Lint Rules
To ensure the build is fully regenerable from this spec, the following rules are enforced deterministically:

**Triage Scoring Engine (`score.mjs`):**
- **Preference-Free Architecture:** The scoring engine holds NO targeting preferences of its own. It contains no hard-coded lanes, startup penalties, title boosts, or sector biases.
- **Criteria-Driven:** The user supplies search criteria at runtime per search (`specs/contracts/search-criteria.contract.yaml`). The engine mechanically applies the regex patterns, conditions, and explicit score modifiers defined in that configuration.
- **Comp Missing:** Never invent comp if missing (flag only).

**Lint Rules / Parser-Safe Constraints (`resolve.mjs`):**
- Dates must be strictly Month YYYY (or MM/YYYY), never Year-only.
- The employer field must lead every role line (no "(via ...)" used to put clients in employer field).
- Word count limit: Maximum 1200 words.
- Banned Claims: The text CV is hard-scanned against the user's explicit banned-claims list extracted from the prose master.

**Discovery Relevance Criteria:**
The discovery agent pulls new emails labeled `job-alerts` via a local Node script connecting to Gmail over IMAP. The script fetches the raw email text, and the agent parses the unstructured body into the `posting.contract.yaml` schema natively. The strict extraction and security criteria are:
- **Server:** Processed locally using an IMAP script (`imap-reader.ts`) connecting to Gmail with an App Password.
- **Security Invariant:** The script opens the mailbox strictly in IMAP `EXAMINE` mode (read-only), which physically prevents any deletion, flag modification, or message moves, preserving the integrity of the inbox.
- **State Tracking (UID):** To determine "new" emails without writing read-receipt flags to the server, the script stores the highest processed IMAP UID locally in `data/local/last_uid.json`. Each run fetches only messages with a UID greater than this stored value, updating the state locally. On the first run, it defaults to processing emails arriving from that moment forward, with an optional date backfill.
- **Title and Company:** Extracted literally.
- **Sector and Size:** Extracted only if definitively stated in the text; never inferred. Null if missing.
- **Location and Remote:** Capture the geographic location. Set `remote` to `true` only if explicitly stated.
- **Compensation:** Extract numeric min/max and currency strictly if present. Never invent, infer, or estimate compensation. Null if missing.
- **JD Core:** Distill exactly the 2-3 sentences that describe the *actual daily work and technical stack*, stripping away generic corporate marketing boilerplate.
- **URL and Sources:** Extract the direct application URL and the source platform (e.g., LinkedIn, Indeed).

## Enrichment & Outbound Fetching
Email digests often contain only "thin" stubs (title, company, URL) without the actual job description. To enable accurate triage scoring, the `enrich` step fetches the full JD from the outbound URL.
- **Tooling & Fragility:** Many job boards use client-side rendering. Enrichment uses a headless browser (Playwright) to execute JS and retrieve the fully rendered DOM. Note that Playwright is a heavy dependency (requires launching Chromium locally) and is the most fragile part of the pipeline. It is expected to need occasional maintenance as job board DOM structures change.
- **Politeness & Posture:** This step makes outbound requests to third-party job boards (fetching their data, not the user's data). This is a very different posture from the local IMAP read. Outbound fetching must be strictly low-volume, rate-limited, and polite with intentional delays between requests to avoid hammering servers.
- **No Targeting Decisions (Pre-Fetch):** To preserve the human's right to override (Gate 1), the enrich step defaults to fetching every valid URL. It NEVER uses the search criteria to make early apply/skip decisions, ensuring all jobs reach the scoring engine so the human can see them.
- **LinkedIn Limitation (Honest Assessment):** LinkedIn aggressively blocks automated headless browsers and plain scraping attempts with auth walls, CAPTCHAs, and obscured guest-view JS rendering. **LinkedIn URLs cannot be reliably fetched by this enrichment step.** The spec accepts this limitation: for LinkedIn-sourced alerts, triage must score based solely on the email stub (title/company), or the human must manually supply the JD text if they wish to pursue it.
- **Text Extraction Noise (Known v1 Limitation):** Extracting the full `document.body.innerText` pulls in page navigation, footers, and related-jobs noise into the `jd_text`. This is acceptable for v1, but is flagged as a limitation to refine later by targeting specific JD container elements.

## Steps
1. **Discovery.** Fetch IMAP alerts and natively parse them into thin posting stubs, deduping across sources.
2. **Enrich.** Apply an initial title filter, then use Playwright to politely fetch the full job descriptions from the destination URLs, accepting the LinkedIn limitation.
3. **Triage.** Score every enriched job against the search criteria and the master's lane evidence, and recommend an action per job (apply, consider, skip) with a one-line why. The agent produces the apply set; the human sees all jobs and can override. Gate 1.
4. **Tailored draft.** Read the prose master and formatting guide. Draft a CV in text using master-verbatim claims. No new claims.
5. **Render and defensibility loop.** Lint the CV text via `resolve.mjs`, then render. Run Jobscan (target 75 percent) and the audit. Surface a vetted resume plus a defensibility note. Human approves. Gate 2.
6. **Outreach.** Cover letter, InMail to the hiring manager one level up, same-day connection-request reminder.
7. **Form fill.** Isolated browser profile fills Workday/ATS from the vetted resume. Never fabricates. Never submits.
8. **Final check.** Review the filled application for accuracy and defensibility. Go / no-go list. Human submits. Gate 3.
9. **Track.** Log the application.

## Evaluation, not tests
Jobscan is a scored judgment with a tolerance band, not a pass/fail gate; iterate toward a strong score. Each skill carries its own evals (trigger, output, and where relevant regression), written before the skill body. The agent's overall output is judged on whether a session converged on something the human wanted, not on per-turn accuracy.
