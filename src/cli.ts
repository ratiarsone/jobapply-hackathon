#!/usr/bin/env npx tsx
import { Command } from 'commander';
import { runScan } from './commands/scan';
import { runTailor } from './commands/tailor';
import 'dotenv/config';

import { runAudit } from './commands/audit.js';

const program = new Command();

program
  .name('jobapply')
  .description('Job application assistant CLI orchestration')
  .version('1.0.0');

program
  .command('scan')
  .description('Run the unattended batch pipeline (discover -> enrich -> triage-score) and output a ranked list.')
  .option('--since <days>', 'Backfill emails from the last N days (only applies if last_uid.json is deleted or empty)')
  .action(async (options) => {
    try {
      await runScan(options);
    } catch (error) {
      console.error("Fatal error during scan:", error);
      process.exit(1);
    }
  });

program
  .command('tailor <job-id>')
  .description('Draft a tailored resume for a specific job-id from the ranked list.')
  .action(async (jobId) => {
    try {
      await runTailor(jobId);
    } catch (error) {
      console.error("Fatal error during tailor:", error);
      process.exit(1);
    }
  });

program
  .command('audit <draft>')
  .description('Run the defensibility audit on a tailored draft.')
  .action(async (draftPath) => {
    try {
      await runAudit(draftPath);
    } catch (error) {
      console.error("Fatal error during audit:", error);
      process.exit(1);
    }
  });

program.parse(process.argv);
