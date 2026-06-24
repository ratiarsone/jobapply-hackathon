/**
 * enrich-jd.ts
 * 
 * IMPLEMENTATION COMMENT (Agent & Tool Use):
 * This script uses Playwright to politely fetch the full job descriptions for postings.
 * It explicitly avoids making any apply/skip targeting decisions (no filters), fetching every 
 * valid URL to preserve the human's right to see and override.
 * It explicitly skips LinkedIn due to known scraping blockers.
 * 
 * Known v1 limitation: document.body.innerText pulls in nav/footer noise into jd_text.
 */

import { chromium } from 'playwright';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

const POSTINGS_FILE = path.join(process.cwd(), 'data', 'local', 'postings.json');
const ENRICHED_FILE = path.join(process.cwd(), 'data', 'local', 'postings_enriched.json');

// Sleep utility for politeness
const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

async function main() {
    let postings = [];
    try {
        const data = await fs.readFile(POSTINGS_FILE, 'utf-8');
        postings = JSON.parse(data);
    } catch (e: any) {
        console.error(`ERROR: Could not read ${POSTINGS_FILE}. Run discovery first.`);
        process.exit(1);
    }

    console.log("Launching Playwright browser...");
    // Launch headless Chromium. This is a heavy dependency.
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    });
    const page = await context.newPage();

    for (const posting of postings) {
        console.log(`\nEvaluating: ${posting.title} at ${posting.company}`);

        // Initialize enrichment_blocked to false for each posting, unless explicitly set to true below.
        // This ensures the field is always present and reflects the current enrichment attempt status.
        posting.enrichment_blocked = false;

        // 1. LinkedIn Limitation
        if (posting.url && posting.url.toLowerCase().includes('linkedin.com')) {
            console.log(" -> SKIPPED (LinkedIn URLs aggressively block headless browsers. Degraded to stub-only scoring.)");
            posting.enrichment_blocked = true; // Contract: Set enrichment_blocked = true
            continue;
        }

        if (!posting.url) {
            console.log(" -> SKIPPED (No URL provided)");
            posting.enrichment_blocked = true; // Contract: Set enrichment_blocked = true
            continue;
        }

        // 2. Polite Fetch
        console.log(` -> Fetching: ${posting.url}`);
        await delay(2000); // Politeness delay

        try {
            await page.goto(posting.url, { waitUntil: 'domcontentloaded', timeout: 30000 });
            
            // Extract the visible text from the body.
            // Note: This inherently captures nav/footer noise, which is an accepted v1 limitation.
            const bodyText = await page.evaluate(() => {
                // Remove scripts and styles for cleaner text
                document.querySelectorAll('script, style, noscript').forEach(el => el.remove());
                return document.body.innerText;
            });

            if (bodyText && bodyText.trim().length > 50) {
                // Store the full text
                posting.jd_text = bodyText.trim().replace(/\n{3,}/g, '\n\n');
                console.log(` -> SUCCESS: Extracted ${posting.jd_text.length} characters of JD.`);
                // enrichment_blocked remains false as it was successful
            } else {
                console.log(" -> WARNING: Fetched page yielded very little text. Anti-scraping wall?");
                posting.enrichment_blocked = true; // Contract: Set enrichment_blocked = true for very little text
            }

        } catch (fetchErr: any) {
            console.log(` -> FAILED: ${fetchErr.message}`);
            posting.enrichment_blocked = true; // Contract: Set enrichment_blocked = true on error
        }
    }

    await browser.close();

    await fs.mkdir(path.dirname(ENRICHED_FILE), { recursive: true });
    await fs.writeFile(ENRICHED_FILE, JSON.stringify(postings, null, 2), 'utf-8');
    console.log(`\nEnrichment complete. Wrote ${postings.length} postings to ${ENRICHED_FILE}.`);
}

main().catch(err => {
    console.error("Fatal error during enrichment:", err);
    process.exit(1);
});