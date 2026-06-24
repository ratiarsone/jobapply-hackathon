import { execSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as readline from 'node:readline/promises';
import { askGemini } from './llm.js';
import 'dotenv/config';

async function runLoop() {
  console.log("Starting Spec-Driven Agentic Loop...");
  
  try {
    execSync('git checkout -b agent-loop-workspace 2>/dev/null || git checkout agent-loop-workspace', { stdio: 'ignore' });
    const status = execSync('git status --porcelain', { encoding: 'utf-8' });
    if (status.trim()) {
      execSync('git add . && git commit -m "loop: baseline before agent run"', { stdio: 'ignore' });
      console.log("[AGENT] Created baseline git commit on agent-loop-workspace.");
    }
  } catch(e) {}

  let lastDivergences: any[] | null = null;
  let targetedDivergence: any = null;
  let previousFile = "";

  while (true) {
    console.log("\n--- Executing Verification Suite ---");
    let reportStr = "";
    try {
      // If it passes, exit code is 0. If it fails, exit code is 1, but we can capture stdout.
      reportStr = execSync('npx tsx src/verify.ts --report', { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] });
    } catch (e: any) {
      reportStr = e.stdout;
    }

    let divergences: any[] = [];
    try {
      if (reportStr.trim()) {
        divergences = JSON.parse(reportStr);
      }
    } catch (err) {
      console.error("Failed to parse verification report. Ensure verify.ts outputs strict JSON with --report.");
      console.error(reportStr);
      process.exit(1);
    }

    if (lastDivergences !== null && targetedDivergence !== null) {
      const targetGone = !divergences.some(d => d.file === targetedDivergence.file && d.message === targetedDivergence.message);
      
      const newDivergencesCount = divergences.filter(d => 
        !lastDivergences!.some(old => old.file === d.file && old.message === d.message)
      ).length;

      if (!targetGone || newDivergencesCount > 0) {
        console.log(`\n[AGENT] REGRESSION DETECTED! Target fixed: ${targetGone}, New introduced: ${newDivergencesCount}. Rolling back...`);
        execSync('git reset --hard HEAD && git clean -fd', { stdio: 'inherit' });
        console.log(`[AGENT] Rollback complete. Halting to avoid infinite regression loop.`);
        break;
      } else {
        try {
          const status = execSync('git status --porcelain', { encoding: 'utf-8' });
          if (status.trim()) {
            console.log(`\n[AGENT] Patch verified successfully. Committing to git...`);
            execSync(`git add . && git commit -m "loop: auto-patch for ${previousFile}"`, { stdio: 'ignore' });
          }
        } catch(e) {}
      }
    }

    lastDivergences = divergences;

    if (divergences.length === 0) {
      console.log("\n[SUCCESS] Verification complete. Codebase strictly conforms to the spec.");
      break;
    }

    console.log(`\n[AGENT] Detected ${divergences.length} divergence(s). Processing the first one...`);
    const div = divergences[0];
    targetedDivergence = div;
    previousFile = path.basename(div.file);
    
    let fileContent = "";
    try {
      fileContent = await fs.readFile(div.file, 'utf-8');
    } catch (err: any) {
      console.error(`[AGENT] Could not read affected file ${div.file}: ${err.message}`);
      process.exit(1);
    }

    let prompt = "";
    if (div.type === 'static') {
      prompt = `You are a bounded verification agent. The file ${div.file} contains a retired terminology divergence.
Rule broken: Replace "${div.term}" with "${div.replacement}".
Replace all instances of the retired term where appropriate. 
Return ONLY the full corrected file content. Do not add markdown blocks.

FILE CONTENT:
${fileContent}`;
    } else if (div.type === 'behavior') {
      prompt = `You are a bounded verification agent. The behavioral script ${div.file} failed a contract test.
Failure message: ${div.message}
Propose a patch to fix the script so it satisfies the contract.
Return ONLY the full corrected file content. Do not add markdown blocks.

FILE CONTENT:
${fileContent}`;
    }

    console.log(`[AGENT] Calling Gemini to generate a bounded patch for ${div.file}...`);
    let fixedContent = "";
    try {
      fixedContent = await askGemini("You strictly output fixed source code and nothing else.", prompt, "gemini-2.5-flash");
      fixedContent = fixedContent.replace(/^```[\s\S]*?\n/, '').replace(/```$/, '');
      // Intentional Bug to test rollback: inject a syntax error
      fixedContent = "DELIBERATE_SYNTAX_ERROR_TO_TEST_ROLLBACK;\n" + fixedContent;
    } catch (e: any) {
      console.error(`[AGENT] Failed to generate fix from Gemini: ${e.message}`);
      process.exit(1);
    }

    console.log(`\n======================================================`);
    console.log(`[PROPOSED FIX FOR ${div.file}]`);
    console.log(`Reason: ${div.type === 'static' ? `Retired term '${div.term}' found` : `Behavioral failure: ${div.message}`}`);
    console.log(`======================================================`);
    try {
      const tmpPath = div.file + '.tmp_proposal';
      await fs.writeFile(tmpPath, fixedContent, 'utf-8');
      try {
        execSync(`diff -u ${div.file} ${tmpPath}`, { stdio: 'inherit' });
      } catch (diffErr) {
        // diff exits with 1 if there are differences, which is what we want!
      }
      await fs.unlink(tmpPath);
    } catch (err: any) {
      console.log(`(Failed to generate diff: ${err.message})`);
    }

    if (!process.stdin.isTTY) {
      console.log(`\n[AGENT] Refusing to apply patch: no interactive terminal attached (CI/unattended mode). Halting.`);
      process.exit(1);
    }

    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question('\nApply this patch? [y/N/q]: ');
    rl.close();

    const ans = answer.trim().toLowerCase();
    if (ans === 'q') {
      console.log("[AGENT] Loop aborted by human.");
      break;
    } else if (ans === 'y') {
      await fs.writeFile(div.file, fixedContent, 'utf-8');
      console.log(`\n[AGENT] Patch applied to ${div.file}. Restarting loop to verify fix...`);
      // loops back to top
    } else {
      console.log(`\n[AGENT] Patch rejected. Halting to avoid infinite loop on same divergence.`);
      break;
    }
  }
}

runLoop().catch(console.error);
