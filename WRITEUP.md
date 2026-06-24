# JobApply: A Spec-Driven, Human-Gated Concierge Pipeline

## The Problem
Applying for specialized roles requires bypassing Applicant Tracking Systems (ATS) through precise tailoring. Doing this correctly takes 2-4 hours per application, turning a job hunt into a high-friction, exhausting process. Existing automated solutions fail across three critical dimensions:

1. **The Hallucination Danger:** Standard LLM wrappers are incentivized to match keywords at all costs. They frequently invent skills, fabricate timelines, or inflate claims to hit a 100% match score. These inflated resumes immediately collapse during technical interviews.
2. **The Privacy Risk:** Your Master CV contains your entire career history, private contact information, and target compensation. Uploading this to a centralized, third-party SaaS platform is a severe privacy leak.
3. **The Time Sink:** The sheer labor of triaging inbox alerts, parsing job descriptions, and rewriting bullet points limits how often a candidate can realistically apply to strong matches.

## The Solution: A Personal Concierge Agent
**JobApply** is a completely localized, privacy-first pipeline designed for the Concierge Agents track. A concierge agent is fundamentally different from a public chatbot: it acts on behalf of a single user, orchestrating tasks across their private data ecosystem. 

Because it handles highly sensitive career data, JobApply lives entirely on the user's machine. It connects a user's private inbox to their private Master CV without ever routing that data to a third-party database. We achieved this through "privacy by pattern": all personal information is stored within `/local/` and `/secrets/` directories that are strictly enforced by `.gitignore`. The code can be shared, but the data never leaves the user's environment.

## Architecture & The Three Human Gates
When an agent automates high-stakes tasks like job applications, autonomous submission is unacceptable. The scripts do the heavy lifting, but the human retains absolute veto power at three critical gates:

### Gate 1: Triage & Discovery
- **Discovery (`scan`):** A robust local script uses safe IMAP `EXAMINE` mode to pull new job alerts directly from the user's Gmail.
- **Enrichment (`enrich`):** It bypasses simple anti-scraping walls using a headless Playwright browser to extract the full Job Description.
- **Triage (`triage-score`):** Gemini scores the role against the user's explicitly defined targeting criteria. The agent produces a ranked list and recommends an action (Apply, Consider, Skip), but the pipeline halts here. **The human must review and select a job to pursue.**

### Gate 2: Tailoring & Audit
- **Tailoring (`tailor`):** Once a job is selected, the tailor skill merges the specific Job Description with the user's prose Master CV and a strict Formatting Guide. Crucially, it is tightly constrained by specific markdown instructions to draw *only* from actual facts, producing a customized markdown CV.
- **Defensibility Audit (`audit`):** Once the draft is generated, this skill acts as a red-team reviewer. It compares the tailored draft against the Master CV, enforcing predefined "Locked Traps" (e.g., ensuring a candidate's brief experience with a technology isn't erroneously applied to their entire 15-year career history). It surfaces any overclaims or tone issues. **The human reads the defensibility note and approves the draft.**

### Gate 3: Submission
- **Final Review & Submit:** The final, vetted markdown resume is approved. The human performs a final visual review and manually submits the application to the employer.

## Key Engineering Decisions & Real Constraints

### 1. The OAuth Restricted-Scope Wall vs. Local IMAP
Initially, the architecture called for using the Gmail API via a standard Google Cloud OAuth app to read job alerts. However, reading a user's inbox requires restricted scopes. Publishing an app with these scopes requires a lengthy, expensive security verification process, which defeats the purpose of an accessible, open-source personal tool. 
**The Pivot:** I shifted to a local IMAP script using an App Password. To maintain the rigorous security posture expected of an OAuth integration, the script enforces read-only safety by using IMAP `EXAMINE` mode and issuing only read operations. Since the App Password grants full mailbox access, this is a behavioral enforcement rather than a physical impossibility, but it ensures the integrity of the user's inbox is preserved.

### 2. Best-Effort Scraping & Honest Limits
Job boards actively deploy countermeasures against scraping. While the enrichment step uses Playwright to render JavaScript and pull full job descriptions, platforms like LinkedIn aggressively block headless browsers with authentication walls and CAPTCHAs.
**The Decision:** Rather than building fragile, cat-and-mouse workarounds that inevitably break, the pipeline accepts this honest limit. If a source blocks the headless browser, the agent gracefully falls back to scoring the job based solely on the email stub (title and company).

### 3. The Preference-Free Scoring Engine
The triage engine (`score.mjs`) is intentionally deterministic and preference-free. The LLM holds no intrinsic biases, startup penalties, title boosts, or sector preferences. It strictly evaluates the posting against the user's runtime search criteria. If compensation is missing from a job description, the engine flags it as unknown rather than attempting to guess or invent a number.

## Mapping to Required Concepts

- **Agent Skills:** The system is modularized into distinct, highly constrained skills (`discover`, `tailor-resume`, `defensibility-audit`). Each skill has a strict input/output contract, preventing scope creep and ensuring predictable LLM behavior.
- **Antigravity:** The entire pipeline was developed and refined using Antigravity. Its agent-assisted IDE environment was instrumental in iterating on the strict prompt constraints and the deterministic linter logic.
- **Security & Privacy:** JobApply is defined by its security posture. The directory-pattern `.gitignore` excludes all `/local/` and `/secrets/` directories from version control. The read-only IMAP connection protects the inbox. Most importantly, the combination of verbatim-prompt constraints and the defensibility audit mitigates the risk of deploying hallucinated facts to a potential employer.
