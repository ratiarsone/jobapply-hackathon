# JobApply - 3 Minute Video Pitch Script

## Scene 1: The Problem & Solution (0:00 - 0:30)
**Visual:** Screen recording of a human staring at a blank Word doc next to an ATS portal.
**Voiceover:** "We all know applying to jobs takes hours if you want to bypass ATS filters. SaaS tools promise to automate it, but they hallucinate fake skills that get you failed in technical interviews, and they require you to upload your entire career history to their servers. Meet JobApply: a privacy-first, spec-driven pipeline that runs locally on my machine. It does the heavy lifting via LLMs but relies on strict human-veto gates."

## Scene 2: Discovery & Triage (0:30 - 1:30)
**Visual:** Terminal split screen. Run `jobapply scan`.
**Voiceover:** "It starts with the discovery phase. A TypeScript CLI script safely reads job alerts from my inbox using IMAP EXAMINE mode. It then triggers a headless Playwright browser to bypass scraping walls and extract the full Job Description. Finally, it calls Gemini to triage every job against my target profile."
*(Show the terminal output generating `ranked_list.md` and halting at GATE 1)*.
**Voiceover:** "This is Gate 1. The code stops. It doesn't apply for me. It provides a ranked list and waits for me to select a job."

## Scene 3: Tailoring (1:30 - 2:00)
**Visual:** Run `jobapply tailor RBC`.
**Voiceover:** "I select the RBC role. The tailor script wakes up. It loads my real Master CV and my strict formatting guide. It merges them with the Job Description using Gemini Pro. It is tightly constrained to draw only from my Master CV and enforces strict accuracy rules to prevent inventing skills."
*(Show the terminal writing `rbc-draft.md`)*.

## Scene 4: Defensibility Audit (2:00 - 2:30)
**Visual:** Run `jobapply audit data/local/drafts/rbc-draft.md`.
**Voiceover:** "Before I submit, the audit script runs a red-team review. It checks the draft against my Master CV for overclaims using predefined 'locked traps.' Here, it caught a 'Profile Years Clause' violation—the draft attached my AI experience to my entire 15-year career, which is historically inaccurate. It flags the error and suggests a defensible fix."

## Scene 5: Conclusion (2:30 - 3:00)
**Visual:** The final approved markdown resume.
**Voiceover:** "This is the power of a spec-driven, LLM-assisted workflow with Human-in-the-Loop gates. It condenses hours of tailoring into 30 seconds, while ensuring every claim is traceable to my real CV and the audit catches overclaims before submission, preserving absolute data privacy. Thank you."
