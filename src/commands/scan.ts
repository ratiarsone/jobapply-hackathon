import { execSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { askGemini } from '../llm';

export async function runScan(options: any = {}) {
  console.log("Starting unattended batch pipeline (`scan`)...");

  // Validate env
  const requiredEnv = ['MASTER_PATH', 'SEARCH_CRITERIA_PATH', 'FORMATTING_GUIDE_PATH', 'GMAIL_ACCOUNT', 'GMAIL_APP_PASSWORD', 'GEMINI_API_KEY'];
  for (const req of requiredEnv) {
    if (!process.env[req]) {
      throw new Error(`Missing required environment variable: ${req}`);
    }
  }

  // Phase A: Discover
  console.log("\n--- Phase A: Discover ---");
  console.log("Starting email scan for new job alerts...");
  const discoverScript = path.join(process.cwd(), '.agents', 'skills', 'discover', 'scripts', 'imap-reader.ts');
  const sinceArg = options.since ? ` --since ${options.since}` : '';
  const discoverOutputRaw = execSync(`npx tsx "${discoverScript}"${sinceArg}`, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] });
  
  // Parse IMAP JSON output
  let imapData;
  try {
    const jsonMatch = discoverOutputRaw.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      imapData = JSON.parse(jsonMatch[0]);
    } else {
      throw new Error("Could not find JSON output from imap-reader.ts");
    }
  } catch (e) {
    console.error("Failed to parse discover script output.");
    throw e;
  }

  const emailCount = imapData.fetched_count || 0;
  console.log(`Fetched ${emailCount} new emails (processed strictly above high-water UID).`);

  let allStubs: any[] = [];
  if (emailCount > 0) {
    console.log("Calling Gemini to parse raw emails into posting stubs (batched)...");
    const discoverSystemPrompt = await fs.readFile(path.join(process.cwd(), '.agents', 'skills', 'discover', 'SKILL.md'), 'utf-8');
    
    const maxEmails = imapData.emails.slice(0, 3);
    const BATCH_SIZE = 1;
    for (let i = 0; i < maxEmails.length; i += BATCH_SIZE) {
      const batch = maxEmails.slice(i, i + BATCH_SIZE);
      console.log(`Processing batch ${Math.floor(i/BATCH_SIZE) + 1} of ${Math.ceil(maxEmails.length/BATCH_SIZE)}...`);
      const discoverUserPrompt = `Extract job postings from these raw emails according to the strict Relevance Criteria into a valid JSON array of objects matching the posting.contract.yaml. Return ONLY valid JSON, no markdown formatting blocks, no extra text.

RAW EMAILS JSON:
${JSON.stringify(batch, null, 2)}`;
      
      let batchStubsStr = await askGemini(discoverSystemPrompt, discoverUserPrompt, 'gemini-2.5-flash');
      batchStubsStr = batchStubsStr.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
      
      try {
        const parsedBatch = JSON.parse(batchStubsStr);
        if (Array.isArray(parsedBatch)) {
          allStubs = allStubs.concat(parsedBatch);
        }
      } catch (e) {
        console.warn(`[WARN] Failed to parse JSON for batch ${Math.floor(i/BATCH_SIZE) + 1}. Skipping batch.`);
      }
    }
  } else {
    console.log("No new emails. Continuing with existing data if any...");
    try {
      allStubs = JSON.parse(await fs.readFile(path.join(process.cwd(), 'data', 'local', 'postings.json'), 'utf-8'));
    } catch(e) {
      allStubs = [];
    }
  }

  const postingsFile = path.join(process.cwd(), 'data', 'local', 'postings.json');
  await fs.mkdir(path.dirname(postingsFile), { recursive: true });
  await fs.writeFile(postingsFile, JSON.stringify(allStubs, null, 2), 'utf-8');
  console.log(`Saved parsing results to ${postingsFile}`);

  // Phase B: Enrich
  console.log("\n--- Phase B: Enrich ---");
  console.log("Fetching full JDs using Playwright...");
  const enrichScript = path.join(process.cwd(), '.agents', 'skills', 'enrich', 'scripts', 'enrich-jd.ts');
  execSync(`npx tsx "${enrichScript}"`, { stdio: 'inherit' });
  console.log("Enrichment complete.");

  // Phase C: Triage-Score
  console.log("\n--- Phase C: Triage-Score ---");
  console.log("Computing deterministic hard scores...");
  const scoreScript = path.join(process.cwd(), '.agents', 'skills', 'triage-score', 'scripts', 'score.mjs');
  const enrichedFile = path.join(process.cwd(), 'data', 'local', 'postings_enriched.json');
  
  const scoreOutputRaw = execSync(`node "${scoreScript}" "${enrichedFile}"`, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] });
  
  let hardScoredPostings;
  try {
    const jsonMatch = scoreOutputRaw.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      hardScoredPostings = JSON.parse(jsonMatch[0]);
    } else {
      throw new Error("Could not find JSON output from score.mjs");
    }
  } catch (e) {
    console.error("Failed to parse score.mjs output:", scoreOutputRaw);
    throw e;
  }

  console.log(`Calling Gemini to perform soft-lane evaluation on ${hardScoredPostings.length} postings...`);
  const triageSystemPrompt = await fs.readFile(path.join(process.cwd(), '.agents', 'skills', 'triage-score', 'SKILL.md'), 'utf-8');
  const searchCriteriaStr = await fs.readFile(process.env.SEARCH_CRITERIA_PATH!, 'utf-8');
  const masterStr = await fs.readFile(process.env.MASTER_PATH!, 'utf-8');

  const triageUserPrompt = `Here are the deterministic hard-scored postings.
Review each posting's jd_core against the SEARCH CRITERIA soft lane preferences, and the MASTER CV evidence.
Output a markdown report with a ranked list.
For each posting, include:
- Title & Company
- Final fit score (0-100)
- Recommended action (apply, consider, or skip)
- A one-line why.

SEARCH CRITERIA:
${searchCriteriaStr}

MASTER CV EVIDENCE:
${masterStr}

POSTINGS TO SCORE:
${JSON.stringify(hardScoredPostings, null, 2)}`;

  const triageReport = await askGemini(triageSystemPrompt, triageUserPrompt, 'gemini-2.5-flash');

  const rankedListFile = path.join(process.cwd(), 'data', 'local', 'ranked_list.md');
  await fs.writeFile(rankedListFile, triageReport, 'utf-8');
  
  console.log("\n=================================");
  console.log("GATE 1: SCAN COMPLETE");
  console.log(`Ranked list generated at: ${rankedListFile}`);
  console.log("Please review the list and run `jobapply tailor <job-id>` for the roles you wish to pursue.");
  console.log("=================================\n");
  
  return emailCount;
}
