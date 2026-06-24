import { execSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as readline from 'node:readline/promises';
import { askGemini } from './llm.js';
import 'dotenv/config';

async function runMetaloop() {
  console.log("=== Starting METALOOP ===");
  console.log("[METALOOP] Phase 1: Running inner loop to converge codebase...");
  
  try {
    // Run the inner loop. We inherit stdio so the human can interact with the inner loop's proposals.
    execSync('npx tsx src/agent-loop.ts', { stdio: 'inherit' });
  } catch (e: any) {
    console.error("[METALOOP] Inner loop exited with error. Aborting metaloop.");
    process.exit(1);
  }

  console.log("\n[METALOOP] Inner loop converged! Phase 2: Running E2E Smoke Tests...");
  
  let reportStr = "";
  try {
    reportStr = execSync('npx tsx src/verify.ts --report --e2e-only', { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch (e: any) {
    reportStr = e.stdout;
  }

  let divergences: any[] = [];
  try {
    if (reportStr.trim()) {
      divergences = JSON.parse(reportStr);
    }
  } catch (err) {
    console.error("[METALOOP] Failed to parse E2E verification report.");
    console.error(reportStr);
    process.exit(1);
  }

  if (divergences.length === 0) {
    console.log("\n[METALOOP SUCCESS] All contracts green AND E2E smoke tests passed. The system is verified working!");
    process.exit(0);
  }

  console.log(`\n[METALOOP] SPEC HOLE DETECTED! System is "green" in fast contracts, but E2E smoke tests failed.`);
  const div = divergences[0];
  console.log(`Failure: ${div.message}`);
  console.log("\n[METALOOP] Calling Gemini to propose a new contract to close this gap...");

  const verifyPath = path.join(process.cwd(), 'src', 'verify.ts');
  let verifyContent = "";
  try {
    verifyContent = await fs.readFile(verifyPath, 'utf-8');
  } catch (err: any) {
    console.error(`[METALOOP] Could not read verify.ts: ${err.message}`);
    process.exit(1);
  }

  const prompt = `You are a meta-architect agent. The system passed all fast contracts but failed this E2E smoke test:
Error: ${div.message}

This means our static/integration contracts in verify.ts have a blind spot (a Spec Hole).
Propose a new structural contract to add to verify.ts that will catch this exact failure in the inner loop, without needing a browser.
Modify verify.ts by adding a new check inside verifyUXContracts() or verifyIntegration().

IMPORTANT: The user requires a strict explanation of the contract. You must output EXACTLY in this format:

<EXPLANATION>
What it checks: [Explain]
Behavior vs String Match: [Does it parse real behavior/AST/structural API output, or is it a raw string match?]
False Pass Risk: [Could this give a false pass? How?]
</EXPLANATION>

<CODE>
[Insert the FULL modified verify.ts file content here. Do not use markdown blocks.]
</CODE>

FILE CONTENT:
${verifyContent}`;

  let explanation = "";
  let fixedVerifyContent = "";
  try {
    let response = await askGemini("You strictly output structured explanations and code.", prompt, "gemini-2.5-pro");
    const expMatch = response.match(/<EXPLANATION>([\s\S]*?)<\/EXPLANATION>/);
    const codeMatch = response.match(/<CODE>([\s\S]*?)<\/CODE>/);
    
    if (expMatch && codeMatch) {
      explanation = expMatch[1].trim();
      fixedVerifyContent = codeMatch[1].trim();
    } else {
      fixedVerifyContent = response.replace(/^```[\\s\\S]*?\\n/, '').replace(/```$/, '');
    }
  } catch (e: any) {
    console.error(`[METALOOP] Failed to generate new contract from Gemini: ${e.message}`);
    process.exit(1);
  }

  console.log(`\n======================================================`);
  console.log(`[PROPOSED CONTRACT ADDITION FOR verify.ts]`);
  console.log(`Reason: To close spec hole causing: ${div.message}`);
  if (explanation) {
    console.log(`\n--- CONTRACT REVIEW ---`);
    console.log(explanation);
  }
  console.log(`======================================================`);
  try {
    const tmpPath = verifyPath + '.tmp_proposal';
    await fs.writeFile(tmpPath, fixedVerifyContent, 'utf-8');
    try {
      execSync(`diff -u ${verifyPath} ${tmpPath}`, { stdio: 'inherit' });
    } catch (diffErr) {
      // diff exits with 1 if there are differences, which is what we want!
    }
    await fs.unlink(tmpPath);
  } catch (err: any) {
    console.log(`(Failed to generate diff: ${err.message})`);
  }



  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question('\nApprove this new contract? [y/N/q]: ');
  rl.close();

  const ans = answer.trim().toLowerCase();
  if (ans === 'q') {
    console.log("[METALOOP] Aborted by human.");
    process.exit(0);
  } else if (ans === 'y') {
    await fs.writeFile(verifyPath, fixedVerifyContent, 'utf-8');
    console.log(`\n[METALOOP] New contract injected into verify.ts. Restarting metaloop to converge against new rules...`);
    // Rerun metaloop via exec to restart the whole process cleanly
    try {
      execSync('npx tsx src/metaloop.ts', { stdio: 'inherit' });
    } catch(e){}
  } else {
    console.log(`\n[METALOOP] Contract rejected. Halting.`);
    process.exit(0);
  }
}

runMetaloop().catch(console.error);
