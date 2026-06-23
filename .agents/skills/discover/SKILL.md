---
name: discover
description: Connects to Gmail via a local read-only IMAP script, fetches new job-alert emails via UID tracking, and natively parses their raw text into structured posting objects.
---

# Discover

Input: New emails labeled `job-alerts` fetched via `imap-reader.ts`.
Output: A JSON array of parsed posting objects saved to `data/local/postings.json`, ready for triage scoring.

This skill is the entry point of the pipeline. It replaces the Gmail MCP connector with a strict EXAMINE-mode IMAP script for structurally safe read-only access. You will run the script, read its raw text output, and leverage your native reasoning to parse the highly unstructured text into the strict `posting.contract.yaml` schema.

## Execution Steps
1. **Fetch:** Run `npx tsx .agents/skills/discover/scripts/imap-reader.ts` to fetch raw text of new emails. The script handles UID tracking and read-only connection automatically.
2. **Read:** Retrieve the plaintext body output produced by the script.
3. **Parse:** For each email, natively extract the job postings into a JSON array matching `specs/contracts/posting.contract.yaml`. You must apply the **Relevance Criteria** (see below) strictly.
4. **Save:** Write the resulting JSON array to `data/local/postings.json`.
5. **Handoff:** Notify the user that discovery is complete and the postings are ready for the `triage-score` skill.

## Relevance Criteria (Strict Extraction Rules)
When parsing the email text into the JSON schema, enforce these rules absolutely. You must act as a precise data extractor, not a creative writer.
- **Title and Company:** Extract literally as written. Do not normalize or guess.
- **Sector and Size:** Extract only if definitively stated in the text; never infer. Set to `null` if missing.
- **Location and Remote:** Capture the explicit geographic location. Set `remote` to `true` ONLY if explicitly stated in the text.
- **Compensation:** Extract numeric `min` and `max` bounds and `currency` strictly if present. NEVER invent, infer, or estimate compensation. Set to `null` if missing.
- **JD Core:** Distill exactly 2-3 sentences describing the *actual daily work and technical stack*. Strip away all generic corporate marketing boilerplate, perks, and filler. 
- **URL and Sources:** Extract the direct application URL. Record the source platform (e.g., "LinkedIn", "Indeed") based on the email sender or context.

If an email contains multiple job postings, extract all of them into the array.
