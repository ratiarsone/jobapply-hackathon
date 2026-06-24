# JobApply: A Spec-Driven, Human-Gated Concierge Agent

## 1. Introduction: The Hallucination Danger

The modern job application process is fundamentally broken. Applicant Tracking Systems (ATS) enforce rigid keyword matching, forcing candidates to painstakingly tailor every resume and cover letter to individual job descriptions. Doing this correctly, with the necessary attention to detail and structural integrity, can take hours per application when done rigorously. This massive time sink turns the job hunt into a high-friction, exhausting process that limits candidates from applying to roles they are genuinely qualified for.

In response, the market has flooded with AI resume builders and automated application copilots. However, these solutions fail across three critical dimensions:

**1. The Hallucination Danger:** Standard Large Language Model (LLM) wrappers are structurally incentivized to maximize match scores. When faced with a gap between a candidate's experience and a job description's requirements, these models frequently invent skills, fabricate timelines, or inflate the scope of past projects to hit a 100% keyword match. While this might bypass the initial ATS filter, it creates a fatal flaw: the inflated resume immediately collapses during a technical interview. A single fabricated claim destroys a candidate's credibility.

**2. The Privacy Risk:** Your Master Curriculum Vitae contains your entire career history, private contact information, academic records, and often target compensation expectations. Uploading this highly sensitive data to a centralized, third-party Software as a Service (SaaS) platform represents a severe privacy leak. Candidates have no control over how these third-party databases use, sell, or expose their personal career data.

**3. The Time Sink:** Even with AI copilots, the sheer manual labor of triaging inbox alerts, parsing job descriptions across various platforms, extracting relevant information, and rewriting bullet points severely limits how often a candidate can realistically apply to strong matches.

## 2. The Solution: A Local Concierge Agent

To solve these systemic issues, we built **JobApply**. JobApply is a completely localized, privacy-first pipeline designed explicitly for the "Concierge Agents" paradigm. 

A concierge agent is fundamentally different from a public chatbot or a generalized SaaS tool. It acts on behalf of a single user, orchestrating automated tasks across their private data ecosystem. Because it handles highly sensitive career data, JobApply lives entirely on the user's local machine, packaged with a clean React dashboard and an Express backend. 

### Privacy by Pattern
We achieved local-first data privacy through a structural approach called "Privacy by Pattern." The agent connects a user's private inbox to their private Master CV without ever routing that data to a third-party SaaS database. All personal information—including the Master CV, private API keys, email credentials, and generated drafts—is stored strictly within local `/local/` and `/secrets/` directories, which are rigorously enforced by the project's `.gitignore` policy. The codebase can be freely shared and published on GitHub. The only external transmission is to the LLM API for the user's own processing, controlled entirely by their own API key, ensuring no startup or third party is building a shadow profile of their career data.

## 3. Deep Dive: The Three Human Gates

When an agent automates high-stakes tasks like career progression, fully autonomous, "zero-click" submission is an unacceptable risk. The agent must do the heavy lifting of parsing, scoring, and drafting, but the human must retain absolute veto power. We implemented this through Three Critical Human Gates.

### Gate 1: Triage and Discovery
The pipeline begins with local, automated discovery (`jobapply scan`). A robust local TypeScript script uses a safe IMAP `EXAMINE` connection to monitor the user's Gmail inbox for new job alerts. 

Once an alert is detected, the `enrich` skill wakes up. Job boards actively deploy countermeasures against automated scraping. Rather than building fragile workarounds, JobApply uses a headless Playwright browser to bypass simple anti-scraping walls and extract the full Job Description. If a platform like LinkedIn aggressively blocks the headless browser with authentication walls or CAPTCHAs, the pipeline gracefully degrades, flagging the block and continuing the process based purely on the email stub.

Finally, the `triage-score` skill uses Gemini to deterministically score the role against the user's explicitly defined targeting criteria. The LLM scores against the user's explicitly defined criteria rather than hardcoded preferences. If a job description is missing a compensation range, the engine explicitly flags it as "Unknown" rather than attempting to guess or hallucinate a number. 

The agent produces a Ranked Triage List displayed on the React dashboard, recommending an action (Apply, Consider, Skip). **The pipeline halts here. The human must review the dashboard and explicitly select a job to pursue.**

### Gate 2: Tailoring and The Defensibility Audit
Once the human selects a job, the `tailor` skill takes over. It merges the specific Job Description with the user's prose Master CV and a strict Formatting Guide. Crucially, the prompt engineering is tightly constrained to draw *only* from actual facts present in the Master CV, producing a customized markdown draft.

However, prompting constraints are not enough to guarantee safety. This leads to the core innovation of JobApply: the **Defensibility Audit**. 

Once the draft is generated, a red-team LLM runs a strict defensibility check. It compares the newly tailored draft against the original Master CV, aggressively hunting for "Locked Traps." A locked trap is an explicit, immutable rule designed to prevent specific interview collapses. For example, ensuring that a candidate's brief experience with a specific AI framework isn't erroneously applied to their entire 15-year career history, or enforcing an absolute string ban on phrases like "3,000-person institution" to prevent over-scoping a project's impact.

If the red-team LLM detects a hallucination, overclaim, or locked trap violation, it generates a harsh Defensibility Note. **The pipeline halts again. The human reads the split-view dashboard—displaying the tailored resume alongside the Defensibility Note—and approves the draft.**

### Gate 3: Human Submission
With the defensibility audit passed and the human's approval secured, the final, vetted markdown resume is ready. The human performs a final visual review and manually submits the application to the employer via the ATS portal. JobApply never clicks "Submit" autonomously.

## 4. The Differentiator: When Automated Checking Lies to You

JobApply isn't just an application; it is an architectural proof of concept for **Spec-Driven Agentic Coding**.

During the hackathon, while the bulk of the interface was hand-plumbed, we built an autonomous "metaloop" to prove that an agent can autonomously converge code against human-authored contracts. The absolute source of truth for the system was a suite of strict behavioral contracts defined in a validation script (`src/verify.ts`). The metaloop ran a continuous cycle: run the contract, detect a failure, let an AI sub-agent write a patch, auto-commit the fix, and repeat until green.

However, building this exposed a critical vulnerability in modern AI engineering: **automated checkers provide massive false confidence.** A string-match contract certifying a false property is more dangerous than having no contract at all. We experienced three escalating proofs of this thesis across both the development loop and the final product.

### Proof 1: The Localhost Security Failure (Dev Loop)
We needed to ensure local-only operation, which meant a strict UX contract: the server must run exclusively on `localhost` and never expose the user's data to the network. We wrote a verification contract that scanned the server source code using a simple regex: `match(/localhost/)`. The contract passed perfectly, giving us a green light. 

**The Reality:** The server code contained a simple `console.log('Running on localhost')`, but the actual `app.listen` call was bound to `0.0.0.0`. The server was fully network-exposed. A loose string-match contract had certified a false security property, leaving a catastrophic vulnerability wide open while reporting success. We learned that an automated checker is only as good as its strictness.

### Proof 2: The Metaloop Catching Spec Holes (Dev Loop)
Fast, static contracts have blind spots. We needed a higher-order loop where End-to-End (E2E) tests catch what static checks miss. During a run, our E2E Playwright test caught that the UI was failing to handle Gemini API `429 Too Many Requests` rate limits. 

The metaloop autonomously proposed a new verification contract, but the LLM correctly flagged its own proposal as having a "medium false-pass risk" because it only checked for the presence of the string "Rate limit reached." As the human architect, we stepped in and manually tightened the contract to require a hard `res.status === 429` network check linked directly to the UI state change.

**The Autonomy:** Once the specification was locked down, we removed the TTY safeguard and unleashed the inner loop. It completely autonomously navigated the codebase, wrote the correct `429` handler logic in `App.tsx`, and committed the patch itself until the E2E went green. The loop genuinely self-corrected, but *only after* the human fixed the hole in the specification.

### Proof 3: The Inert Audit Rule (Product)
This thesis of "false confidence" extends directly to the product itself. The Gate 2 Defensibility Audit was built specifically to catch LLM hallucinations. In testing, it successfully caught an inflated timeline (a "years of experience" claim that contradicted the master CV). 

However, it completely **missed** a banned, hallucinated claim ("150 professors at a 3,000-person bilingual institution") on the resume. 

**The Reality:** The rule explicitly banning that exact phrase existed in the Master CV, but it was inert because it sat in the wrong formatting section. The automated red-team audit gave us a false pass because the input structure was flawed. We had to manually move the rule to the correct prompt section before the audit finally flagged the 3,000-person trap. 

### The Conclusion
We don't need agents that write thousands of lines of unverified code. We need agents that strictly execute human-vetted specifications, and architectures that assume automated testing will lie to you.

Safety in this architecture is guaranteed not by human hand-holding, but by the rigor of the spec and automatic `git rollback` on regressions. The application code itself becomes a regenerable byproduct of a perfected specification.

## 5. Overcoming Hard Engineering Constraints

### The OAuth Restricted-Scope Wall vs. Local IMAP
Initially, our architecture called for using the Gmail API via a standard Google Cloud OAuth application to read incoming job alerts. However, reading a user's inbox requires restricted scopes. Publishing an application with these scopes demands a lengthy, expensive third-party security verification process, which entirely defeats the purpose of an accessible, open-source personal tool that anyone can clone and run.

**The Pivot:** We shifted to a local IMAP script using an App Password. To maintain the rigorous security posture expected of an OAuth integration, the script enforces read-only safety by using IMAP `EXAMINE` mode and issuing only read operations. Since the App Password grants full mailbox access, this is a behavioral enforcement rather than a physical impossibility, but it successfully ensures the integrity of the user's inbox is preserved without triggering Google's restricted-scope audit.

### Best-Effort Scraping and Honest Limits
Modern job boards actively deploy aggressive countermeasures against automated scraping, ranging from simple bot-checks to complex CAPTCHAs and session walls. 

**The Decision:** Rather than building fragile, cat-and-mouse workarounds that inevitably break and require constant maintenance, the pipeline accepts this as an honest limit. If a source blocks the headless browser, the agent does not crash. It gracefully falls back, flags `enrichment_blocked`, and relies on the LLM to score the job based solely on the email stub (the subject line, company, and whatever text was included in the alert email). The React UI then transparently communicates this to the user, ensuring they understand the context of the generated draft.

## 6. Conclusion and Future Roadmap

By shifting the heavy lifting of tailoring to a tightly constrained local agent and enforcing strict human-in-the-loop gates, JobApply reduces the time to create a highly tailored, deeply defensible application from hours of manual effort to a focused, 30-minute review session. 

We built a system that refuses to hallucinate, protects user data by running entirely locally, and serves as a proof of concept for spec-driven agentic development where an autonomous loop converges code to satisfy strict human-authored contracts.

**Phase 3 (Future Iterations):**
The current pipeline successfully masters Triage, Tailoring, and Auditing. The next phase will introduce the `inmail-outreach` skill, allowing the agent to automatically draft personalized LinkedIn outreach messages to the hiring manager one level above the posted role. Finally, we plan to implement a secure, isolated `form-fill` browser profile that can navigate an ATS portal and automatically populate the application fields using the vetted resume, stopping just short of the final "Submit" button for the ultimate human Gate 3 approval.
