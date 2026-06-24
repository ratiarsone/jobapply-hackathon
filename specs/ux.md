# UX Specification: JobApply Local Web Interface

This specification governs the design and behavior of the JobApply graphical interface. It adheres to the core principle: the code is a regenerable output of the spec.

## 1. The Interface Architecture
**Decision:** A local-first Web Application (React + Vite via `npm run dev`) paired with a local Express API server. 
**Why:** The existing stack is Node.js/TypeScript. A local web app seamlessly integrates with these scripts via a lightweight API without requiring a complex Electron wrapper. The browser UI communicates strictly with `localhost`, ensuring no data ever leaves the machine. It is a visual wrapper around the existing `scan`, `tailor`, and `audit` pipeline—not a rewrite.

## 2. Screens and Flow
The application flow mirrors the Three Human Gates:

1. **Dashboard & Setup (Entry Point)**
   - **Purpose:** Health check and pipeline entry.
   - **Shows:** Status of `.env` configuration, Master CV presence, and the last run time.
   - **Action:** A prominent "Scan Inbox for New Jobs" button.
2. **Ranked Job List (Gate 1)**
   - **Purpose:** Triage review and job selection.
   - **Shows:** A cleanly formatted table of jobs from the recent scan, displaying Title, Company, Match Score, and the LLM's Recommendation (Apply/Consider/Skip) with the one-line rationale.
   - **Action:** User can click a job to expand details, or click a "Tailor Resume" button to advance a specific job. The pipeline halts here until the human acts.
3. **Job Detail & Tailor View**
   - **Purpose:** Display the generated CV draft.
   - **Shows:** The full Job Description on the left, and the newly generated markdown CV draft (`-draft.md`) on the right.
   - **Action:** User clicks "Run Defensibility Audit" to trigger Gate 2.
4. **Defensibility View (Gate 2)**
   - **Purpose:** Red-team review of the drafted claims.
   - **Shows:** The CV draft side-by-side with the Audit Note, highlighting flagged traps or overclaims.
   - **Action:** User reviews the flags, manually adjusts the draft if needed, and clicks "Approve & Finalize." (Gate 3 submission remains external/manual).

## 3. Command Mapping
The frontend API will strictly wrap the existing TypeScript commands. The UI actions map 1:1 to the CLI logic:
- **"Scan Inbox"** -> Executes `runScan()` (wraps `src/commands/scan.ts`).
- **"Tailor Resume"** -> Executes `runTailor(jobId)` (wraps `src/commands/tailor.ts`). Reads from `postings_enriched.json` (matching the `jobId` as a case-insensitive substring against company or title) and writes to `data/local/drafts/`.
- **"Run Defensibility Audit"** -> Executes `runAudit(draftPath)` (wraps `src/commands/audit.ts`). 

## 4. Invariants to Preserve
- **Local-First:** The frontend makes no outbound requests to any third-party servers. All requests go to the local Express backend, which talks to Gemini and Gmail using the user's local credentials.
- **The Human Gates:** The UI requires explicit human action to advance at each gate; there is no automatic-advance path. The user must click to tailor a specific job and click to approve an audited draft.
- **Privacy Model:** The UI backend must only read/write to the `data/local/` and `master/local/` directories, respecting the existing directory-pattern `.gitignore` protections.

## 5. Behavior Contracts (Edge Cases & Reality)
The UI must elegantly handle the known pipeline realities:
- **Scan with no new emails:** If the IMAP script returns 0 emails, the UI displays: *"No new job alerts found since last check. Displaying existing job list."*
- **Enrichment Failure (e.g., LinkedIn):** If Playwright hits an auth wall or CAPTCHA, the UI displays a warning banner on that specific job: *"Full description blocked by platform. Scored based on email stub."*
- **Missing Compensation:** If the engine finds no compensation data, the UI displays *"Unknown"* rather than rendering a zero or attempting an LLM estimate.
- **API Rate Limits:** If the Gemini API hits a `429 Too Many Requests` during batched triage, the UI displays a progress bar that pauses with a message: *"Rate limit reached. Pausing for cooldown..."*
