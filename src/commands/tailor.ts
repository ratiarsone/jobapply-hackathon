import * as fs from 'fs/promises';
import * as path from 'path';
import { askGemini } from '../llm.js';
import dotenv from 'dotenv';

dotenv.config();

export async function runTailor(jobId: string) {
  console.log(`Starting tailor for job ID / Company: ${jobId}...`);

  // 1. Load the enriched postings
  const postingsPath = path.join(process.cwd(), 'data', 'local', 'postings_enriched.json');
  let postings = [];
  try {
    const data = await fs.readFile(postingsPath, 'utf-8');
    postings = JSON.parse(data);
  } catch (err) {
    console.error("Could not read postings_enriched.json. Have you run `jobapply scan` yet?");
    process.exit(1);
  }

  // 2. Find the matching posting (case-insensitive match against company or title)
  const targetStr = jobId.toLowerCase();
  const posting = postings.find((p: any) => 
    p.company?.toLowerCase().includes(targetStr) || 
    p.title?.toLowerCase().includes(targetStr)
  );

  if (!posting) {
    console.error(`Could not find a posting matching "${jobId}" in postings_enriched.json.`);
    process.exit(1);
  }

  console.log(`Found matching posting: ${posting.title} at ${posting.company}`);

  // 3. Load user specs
  const masterPath = process.env.MASTER_PATH;
  const formattingGuidePath = process.env.FORMATTING_GUIDE_PATH;

  if (!masterPath || !formattingGuidePath) {
    console.error("Please ensure MASTER_PATH and FORMATTING_GUIDE_PATH are set in your .env");
    process.exit(1);
  }

  const masterCv = await fs.readFile(masterPath, 'utf-8');
  const formattingGuide = await fs.readFile(formattingGuidePath, 'utf-8');
  const skillPrompt = await fs.readFile(path.join(process.cwd(), '.agents', 'skills', 'tailor-resume', 'SKILL.md'), 'utf-8');

  // 4. Call Gemini
  const model = process.env.TAILOR_MODEL || 'gemini-2.5-pro';
  console.log(`Calling Gemini (${model}) to tailor the resume...`);

  const userPrompt = `Target Job Posting:\n${JSON.stringify(posting, null, 2)}\n\nFormatting Guide:\n${formattingGuide}\n\nMy Prose Master CV:\n${masterCv}\n\nPlease generate the tailored text CV draft following the SKILL.md instructions strictly. Return ONLY the markdown draft.`;

  const draftText = await askGemini(skillPrompt, userPrompt, model);

  // 5. Write the draft
  const draftsDir = path.join(process.cwd(), 'data', 'local', 'drafts');
  await fs.mkdir(draftsDir, { recursive: true });

  const safeCompanyName = (posting.company || 'unknown').replace(/[^a-z0-9]/gi, '_').toLowerCase();
  const outputPath = path.join(draftsDir, `${safeCompanyName}-draft.md`);

  await fs.writeFile(outputPath, draftText, 'utf-8');
  console.log(`\n=================================`);
  console.log(`GATE 2: DRAFT READY`);
  console.log(`Tailored draft written to: ${outputPath}`);
  console.log(`Please run \`jobapply audit ${outputPath}\` to verify defensibility.`);
  console.log(`=================================`);
}
