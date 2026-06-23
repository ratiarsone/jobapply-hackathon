---
name: enrich
description: Fetches the full job descriptions from outbound URLs for postings discovered via email alerts, using a rate-limited headless browser.
---

# Enrich

Input: The `data/local/postings.json` file produced by the `discover` skill.
Output: An updated JSON file (`data/local/postings_enriched.json`) containing the full `jd_text` for candidate jobs, ready for `triage-score`.

Email alerts often provide only thin stubs (title, company, URL). The `enrich` skill fills the gap by fetching the actual job description from the destination URL.

## Execution Steps
1. **Fetch JDs:** Run `npx tsx .agents/skills/enrich/scripts/enrich-jd.ts`.
   - This script reads `data/local/postings.json`.
   - It fetches every valid URL without making any early apply/skip targeting decisions, preserving the human's right to override later.
   - It uses Playwright to politely fetch the full job descriptions for the jobs.
   - It outputs `data/local/postings_enriched.json`.
2. **Handle Limitations:** Acknowledge that LinkedIn URLs are skipped or will fail gracefully due to aggressive anti-scraping blockers. This is an accepted spec limitation; do not attempt to bypass LinkedIn auth walls.
3. **Handoff:** Notify the user that enrichment is complete and the enriched postings are ready for the `triage-score` skill.
