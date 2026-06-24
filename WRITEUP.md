# JobApply: A Spec-Driven, Human-Gated Concierge Pipeline

## The Problem
Applying for specialized roles requires bypassing Applicant Tracking Systems (ATS) through precise tailoring. Doing this correctly takes 2-4 hours per application, turning a job hunt into a high-friction, exhausting process. Existing automated solutions fail across three critical dimensions:

1. **The Hallucination Danger:** Standard LLM wrappers are incentivized to match keywords at all costs. They frequently invent skills, fabricate timelines, or inflate claims to hit a 100% match score. These inflated resumes immediately collapse during technical interviews.
2. **The Privacy Risk:** Your Master CV contains your entire career history, private contact information, and target compensation. Uploading this to a centralized, third-party SaaS platform is a severe privacy leak.
3. **The Time Sink:** The sheer labor of triaging inbox alerts, parsing job descriptions, and rewriting bullet points limits how often a candidate can realistically apply to strong matches.

## The Solution: A Personal Concierge Agent
**JobApply** is a completely localized, privacy-first pipeline designed for the Concierge Agents track. A concierge agent is fundamentally different from a public chatbot: it acts on behalf of a single user, orchestrating tasks across their private data ecosystem. 

Because it handles highly sensitive career data, JobApply lives entirely on the user's machine, packaged with a clean React dashboard and Express backend. It connects a user's private inbox to their private Master CV without ever routing that data to a third-party database. We achieved this through "privacy by pattern": all personal information is stored within `/local/` and `/secrets/` directories that are strictly enforced by `.gitignore`.

## Architecture & The Three Human Gates
When an agent automates high-stakes tasks like job applications, autonomous submission is unacceptable. The scripts do the heavy lifting, but the human retains absolute veto power at three critical gates in the UI:

### Gate 1: Triage & Discovery
- **Discovery (`scan`):** A robust local script uses safe IMAP `EXAMINE` mode to pull new job alerts directly from the user's Gmail.
- **Enrichment (`enrich`):** It bypasses simple anti-scraping walls using a headless Playwright browser to extract the full Job Description.
- **Triage (`triage-score`):** Gemini scores the role against the user's explicitly defined targeting criteria. The agent produces a Ranked Triage List displayed on the dashboard, but the pipeline halts here. **The human must review and select a job to pursue.**

### Gate 2: Tailoring & Audit
- **Tailoring (`tailor`):** Once a job is selected, the tailor skill merges the specific Job Description with the user's prose Master CV and a strict Formatting Guide. Crucially, it is tightly constrained to draw *only* from actual facts, producing a customized draft.
- **Defensibility Audit (`audit`):** This is the core innovation. Once the draft is generated, a red-team LLM runs a defensibility check. It compares the tailored draft against the Master CV, strictly enforcing predefined "Locked Traps" (e.g., catching absolute string bans like a "3,000-person institution" claim). **The human reads the split-view defensibility note and approves the draft.**

### Gate 3: Submission
- **Final Review & Submit:** The final, vetted markdown resume is approved. The human performs a final visual review and manually submits the application to the employer.

## Spec-Driven Development: The Metaloop
JobApply isn't just an application; it's an architectural proof of **Spec-Driven Agentic Coding**.

Instead of writing application code manually, we built an autonomous "metaloop". The source of truth for the system is a suite of strict behavioral contracts defined in `src/verify.ts`. We specify exactly how the UI should handle missing compensation strings, rate limits, or anti-scraping blocks. 

The metaloop then runs a continuous, autonomous cycle:
1. It runs the E2E E2E contracts.
2. If a contract fails, an AI sub-agent reads the failure trace.
3. The agent patches the React frontend or Express backend.
4. It auto-commits the fix and re-runs the verifier.

Safety is guaranteed not by human hand-holding, but by the rigor of the spec and automatic `git rollback` on regressions. This means the code is simply a regenerable byproduct of a perfected specification.

## Key Engineering Decisions

### 1. The OAuth Restricted-Scope Wall vs. Local IMAP
Reading a user's inbox requires restricted Google OAuth scopes. Publishing an app with these scopes requires a lengthy, expensive security verification process. 
**The Pivot:** We shifted to a local IMAP script using an App Password, enforcing read-only safety by using IMAP `EXAMINE` mode.

### 2. Best-Effort Scraping & Honest Limits
Job boards actively deploy countermeasures against scraping. 
**The Decision:** Rather than building fragile workarounds, the pipeline accepts this honest limit. If LinkedIn blocks the headless browser, the backend flags `enrichment_blocked`, and the UI gracefully warns the user that scoring was based solely on the email stub.

## Mapping to Required Concepts
- **Agent Skills:** The system is modularized into distinct, highly constrained skills (`discover`, `tailor-resume`, `defensibility-audit`). Each skill has a strict input/output contract.
- **Antigravity:** The entire pipeline, including the UI and the metaloop, was developed using Antigravity.
- **Security & Privacy:** The directory-pattern `.gitignore` excludes all personal data, and the rigorous defensibility audit mitigates the risk of hallucinated facts.
