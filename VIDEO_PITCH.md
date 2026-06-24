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
**Visual:** Select 'Red Ventures' in the "Tailor Resume" input and click Tailor.
**Voiceover:** "I select the Red Ventures role. The tailor backend wakes up. It loads my real Master CV and my strict formatting guide. It merges them with the Job Description using Gemini Pro. It is tightly constrained to draw only from my Master CV and enforces strict accuracy rules to prevent inventing skills."
*(Show the UI displaying the Draft Output in the split-view for Red Ventures).*

## Scene 4: Defensibility Audit (1:45 - 2:15)
**Visual:** Click "Run Defensibility Audit".
**Voiceover:** "Before I submit, the audit script runs a red-team review. Here, it caught an aspirational 'Staff Engineer Agentic Workflows' headline that isn't supported by my actual experience. It flags the error and presents the defensibility note right next to the draft. But the audit isn't magic. On another resume, it caught one inflated claim and completely missed a banned one, and I had to find the miss myself. That's exactly why there's a human gate; automated checks always have blind spots."
*(Show the Defensibility Result UI with the red warning).*

## Scene 5: The Metaloop Architecture (2:15 - 2:45)
**Visual:** Show `verify.ts` failing on a 429 rate limit, then the terminal showing the metaloop proposing a contract, the human tightening it, and the loop patching `App.tsx` until green.
**Voiceover:** "How did we build this? Most of the interface I built by hand, but I also built an autonomous loop that, in demonstrated cases, writes and patches code itself until it satisfies the contracts I define. I own the spec; the loop owns the code. For example, our End-to-End test caught the UI failing on a Gemini API rate limit. The metaloop autonomously proposed a new contract, but correctly flagged its own proposal as having a false-pass risk. I stepped in and tightened the spec. Once the spec was locked, the loop took over: it autonomously navigated the React codebase, wrote the 429 handler logic, patched the UI, and verified the fix until the test went green."

## Scene 6: Conclusion (2:45 - 3:00)
**Visual:** The final approved markdown resume.
**Voiceover:** "This is the power of a spec-driven, LLM-assisted workflow with Human-in-the-Loop gates. It condenses hours of tailoring into a focused review of minutes, catches overclaims before submission, and guarantees local-first privacy—data is never routed to a third-party database; the only external call is to the LLM API you control. Thank you."
