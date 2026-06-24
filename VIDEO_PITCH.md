# JobApply - 3 Minute Video Pitch Script

## Scene 1: The Problem & Solution (0:00 - 0:30)
**Visual:** Screen recording of a human staring at a blank Word doc next to an ATS portal.
**Voiceover:** "We all know applying to jobs takes hours if you want to bypass ATS filters. SaaS tools promise to automate it, but they hallucinate fake skills that get you failed in technical interviews, and they require you to upload your entire career history to their servers. Meet JobApply: a privacy-first, spec-driven pipeline that runs locally on your machine. It does the heavy lifting via LLMs but relies on strict human-veto gates."

## Scene 2: Discovery & The Ranked List (0:30 - 1:15)
**Visual:** The JobApply React dashboard. Click "Scan Inbox".
**Voiceover:** "It starts with the discovery phase. A local TypeScript script safely reads job alerts from my inbox using IMAP EXAMINE mode, triggering a headless Playwright browser to bypass scraping walls and extract the full Job Description. Gemini then triages every job against my target profile."
*(Show the UI generating the Ranked Triage List and halting at GATE 1)*.
**Voiceover:** "This is Gate 1. The code stops. It doesn't apply for me. It provides a ranked list and waits for me to select a job."

## Scene 3: Tailoring (1:15 - 1:45)
**Visual:** Type 'Mozilla' in the "Tailor Resume" input and click Tailor.
**Voiceover:** "I select the Mozilla role. The tailor backend wakes up. It loads my real Master CV and my strict formatting guide. It merges them with the Job Description using Gemini Pro. It is tightly constrained to draw only from my Master CV and enforces strict accuracy rules to prevent inventing skills."
*(Show the UI displaying the Draft Output in the split-view).*

## Scene 4: Defensibility Audit (1:45 - 2:15)
**Visual:** Click "Run Defensibility Audit".
**Voiceover:** "Before I submit, the audit script runs a red-team review. It checks the draft against my Master CV for overclaims using predefined 'locked traps.' Here, it caught a 'Profile Years Clause' violation—or a strict string ban like '3,000-person institution'. It flags the error and presents the defensibility note right next to the draft."
*(Show the Defensibility Result UI with the red warning).*

## Scene 5: The Metaloop Architecture (2:15 - 2:45)
**Visual:** Show `verify.ts` and the terminal running the `npm run metaloop` autonomous patch cycle.
**Voiceover:** "How did we build this? Using an autonomous, agentic metaloop. We wrote behavioral contracts in a linter, and the AI agent automatically loops, writing code, running tests, and applying patches until the UI and backend perfectly satisfy the spec. We don't write code—we write specs."

## Scene 6: Conclusion (2:45 - 3:00)
**Visual:** The final approved markdown resume.
**Voiceover:** "This is the power of a spec-driven, LLM-assisted workflow with Human-in-the-Loop gates. It condenses hours of tailoring into 30 seconds, catches overclaims before submission, and preserves absolute data privacy. Thank you."
