import * as fs from 'fs/promises';
import * as path from 'path';
import { askGemini } from '../llm.js';
import dotenv from 'dotenv';

dotenv.config();

export async function runAudit(draftPath: string) {
  console.log(`Starting defensibility audit for draft: ${draftPath}...`);

  // 1. Load the draft
  const fullDraftPath = path.resolve(process.cwd(), draftPath);
  let draftText = '';
  try {
    draftText = await fs.readFile(fullDraftPath, 'utf-8');
  } catch (err) {
    console.error(`Could not read draft file at ${fullDraftPath}.`);
    process.exit(1);
  }

  // 2. Load user specs
  const masterPath = process.env.MASTER_PATH;

  if (!masterPath) {
    console.error("Please ensure MASTER_PATH is set in your .env");
    process.exit(1);
  }

  const masterCv = await fs.readFile(masterPath, 'utf-8');
  const skillPrompt = await fs.readFile(path.join(process.cwd(), '.agents', 'skills', 'defensibility-audit', 'SKILL.md'), 'utf-8');

  // 3. Call Gemini
  const model = process.env.TAILOR_MODEL || 'gemini-2.5-pro';
  console.log(`Calling Gemini (${model}) to perform the defensibility audit...`);

  const userPrompt = `Draft Text to Audit:\n${draftText}\n\nMy Prose Master CV (Source of Truth):\n${masterCv}\n\nPlease generate the defensibility note strictly following the SKILL.md instructions. Evaluate the Draft Text against the Master CV for tone and overclaim. Focus particularly on the locked traps. Return ONLY the markdown note.`;

  const auditResult = await askGemini(skillPrompt, userPrompt, model);

  // 4. Write the audit note
  const parsedPath = path.parse(fullDraftPath);
  const outputPath = path.join(parsedPath.dir, `${parsedPath.name}-audit.md`);

  await fs.writeFile(outputPath, auditResult, 'utf-8');
  console.log(`\n=================================`);
  console.log(`GATE 2: AUDIT COMPLETE`);
  console.log(`Defensibility note written to: ${outputPath}`);
  console.log(`Please review the note. If the draft passes, you may manually submit it (Gate 3).`);
  console.log(`=================================`);
}
