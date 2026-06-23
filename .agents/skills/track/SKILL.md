---
name: track
description: Log a submitted application and its metadata to the tracker, and surface follow-up dates. Use after an application is submitted, when the user wants to record an application, or asks what needs following up. It writes one row per application and feeds weekly planning. Phase 3. Starts as a local file.
---

# Track

Build status: queued for Phase 3. Write eval cases first (triggers, plus a case checking every required column is written). Until built, keep the tracker by hand.

Input: the submitted application's details.
Output: one row in the tracker, plus any follow-up dates due.

## What to log
company, role, req id, date submitted, status, resume version used, the defensibility note, hiring-manager contact, follow-up dates.

## Where it lives
Start as a local file (CSV or SQLite), not a service. The point is the rep and the weekly view, not infrastructure. Move to Sheets only if the human wants it there, which is when the optional `gdrive` MCP server turns on.

## The open loop this does not close
The tracker records what was sent. It does not send. Hitting submit and following up stay the human's, by design. The tool scales the rep; it is not a substitute for doing it.

## Do not
- Treat tracking as the work. The work is the application.
- Stand up a service when a file does the job.
