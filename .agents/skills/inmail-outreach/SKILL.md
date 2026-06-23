---
name: inmail-outreach
description: Draft the LinkedIn InMail to the hiring manager one level above the posted role, plus the same-day blank connection-request reminder. Use after the resume is vetted, when the user wants outreach for a role they applied to, or asks for the InMail. It looks up the hiring manager one level up and their LinkedIn URL, then drafts in the established format. Phase 2.
---

# InMail outreach

Build status: queued for Phase 2. Write eval cases first (triggers, plus output cases checking the exact format below and master-only credentials). Until built, send the InMail by hand using the format here.

Input: the role, the company, the vetted resume, `data/master-repo.yaml`, web lookup for the hiring manager.
Output: an InMail draft and a reminder. Draft tier. The human sends both.

## Who to target
The hiring manager one level above the posted role. Find their LinkedIn URL by web search. If the level-up manager is unclear, surface the best candidate and let the human confirm.

## The format, locked
- Subject: `Applied for [Exact Role Title]`
- Body: two to three sentences. Lead with the single strongest credential for that domain, at master strength. Close with: "Wanted to flag my application in case it's useful."
- No meeting ask.
- Same day: remind the human to send a blank connection request to the same person.

## Style
Plain, short, no banned words, no em dashes, no pre-conceding.

## Do not
- Ask for a meeting.
- Claim anything not in the master.
- Send. The human sends the InMail and the connection request.
