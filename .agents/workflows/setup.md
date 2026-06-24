Read AGENTS.md and .agents/rules/project-context.md before you do anything. Operate under those rules for this whole task. You are setting this project up and bringing it to the point where I can run my first application through it. Do the automatable setup yourself. Stop at the parts only I can do and report them. Do not apply to anything, do not send anything, do not submit anything, and do not mark the master verified. Work in order, and after each numbered step tell me the result in one or two lines before moving on.

1. Confirm the rules loaded. State the non-negotiable back to me in one sentence, so I know AGENTS.md is in your context.

2. Check prerequisites on this machine and report what is present and what is missing. Check: node version; python3 and the pyyaml module, which resolve.mjs needs to parse YAML; and soffice, pdftoppm, and reportlab for the resume-render handoff. If a trivial Python or Node package is missing (pyyaml), install it and tell me. If anything needs sudo or a system package manager (LibreOffice, pdftoppm), stop and ask before installing.

3. Put the project under version control if it is not already. Run git init, then make one commit of the current scaffold. Confirm git status is clean afterward. This matters because the prose master (MASTER_PATH) is the one file I cannot regenerate.

4. Smoke-test the scoring script so I know it runs on this machine, not just where it was built.
   - Generate a small throwaway postings.json with two or three plausible but fake postings. Run: node .agents/skills/triage-score/scripts/score.mjs postings.json data/search-criteria.yaml. Report whether it returns scored rows.
   - Delete the throwaway files when done.

5. Check that the Phase 1 skills actually trigger, because the most common failure is a skill that never gets invoked. For each of triage-score, tailor-resume, resume-render, and defensibility-audit, read evals/<skill>/cases.yaml. For the trigger_positive phrases, tell me which skill you would invoke. For the trigger_negative phrases, confirm you would not invoke that skill. If any positive phrase does not route to its own skill, propose a tighter description line for that skill's frontmatter and show me the change. Do not edit any skill without my ok.

6. Surface the master's state without touching it. Read the prose text file at MASTER_PATH. Confirm that it exists and looks like a valid CV. Do not edit the master. Verifying the facts is mine to do.

7. Prepare the Gmail connection but do not fake it. Tell me exactly what I need to do: create a Gmail App Password and set the GMAIL_APP_PASSWORD environment variable in .env. Do not invent credentials. If I have not set this up yet, note it as pending; I can paste a posting by hand to test the rest.

When you finish, give me a short report in three lists: what you completed, what is missing or failed with the fix for each, and what is waiting on me. What is waiting on me should be exactly three things: verify and commit the master, confirm search-criteria.yaml matches my targeting, and create the Gmail App Password. Stop there. Do not start applying.