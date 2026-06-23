// resolve.mjs: Lint a drafted text CV against the prose master's banned claims and parser-safe rules.
//
// IMPLEMENTATION COMMENT (Agent & Tool Use):
// This script is called by the `resume-render` skill. The agent uses this tool as a
// deterministic linter to structurally enforce parser-safe rules (dates, employer positioning,
// word counts) and to execute a hard string-match against the user's banned claims list.
// This ensures that even if an LLM hallucinated a banned phrase or messed up date formatting
// during the drafting step, it will be deterministically caught and flagged here before rendering.
//
// Usage: node resolve.mjs cv-draft.txt
// Reads MASTER_PATH from environment to load banned claims.

import { readFileSync } from "node:fs";

const [, , cvPath] = process.argv;
if (!cvPath) { console.error("usage: node resolve.mjs <cv-draft.txt>"); process.exit(1); }

const cvText = readFileSync(cvPath, "utf8");
const masterPath = process.env.MASTER_PATH || "master/sample/master-repo.sample.txt";

let masterText = "";
try {
  masterText = readFileSync(masterPath, "utf8");
} catch (e) {
  console.warn(`Warning: Could not read master at ${masterPath}. Proceeding without banned claims check.`);
}

// Extract banned claims from the prose master.
// We look for a section "### Banned claims" and read list items until the next section.
const bannedClaims = [];
const bannedMatch = masterText.match(/### Banned claims\n([\s\S]*?)(?=###|$)/i);
if (bannedMatch) {
  const lines = bannedMatch[1].split("\n");
  for (const line of lines) {
    const claimMatch = line.match(/^[-*]\s+(.*)$/);
    if (claimMatch && claimMatch[1].trim()) {
      bannedClaims.push(claimMatch[1].trim());
    }
  }
}

const errors = [];

// 1. Lint banned claims
const flatCvText = cvText.toLowerCase();
for (const b of bannedClaims) {
  const frag = b.toLowerCase();
  if (flatCvText.includes(frag)) {
    errors.push(`banned claim risk found in CV: "${b}"`);
  }
}

// 2. Parser-safe rule: dates must be Month YYYY (or MM/YYYY).
// Look for lines that end with a date range or have a date range on the right side.
// This is a heuristic check: if we see a 4-digit year by itself like "2020 - 2024" without months, that's a flag.
const lines = cvText.split("\n");
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (/(?:19|20)\d{2}\s*-\s*(?:19|20)\d{2}/.test(line) && !/(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|[A-Za-z]+)\s+(?:19|20)\d{2}/i.test(line)) {
     if (!/present/i.test(line)) {
        errors.push(`parser-safe date violation on line ${i + 1}: Use Month YYYY instead of Year-only. Line: "${line.trim()}"`);
     }
  }
}

// 3. Word count limit check
// Target: under 1000 for non-exec, 1200 max. We will flag if > 1200.
const wordCount = cvText.split(/\s+/).filter(w => w.length > 0).length;
if (wordCount > 1200) {
  errors.push(`word count limit exceeded: ${wordCount} words (max 1200)`);
}

// 4. Parser-safe rule: Real employer leads every role line.
// Look for common pattern: title | employer | dates or employer | title | dates
// We look for lines containing "(via " or similar which might indicate "via agency" instead of leading with employer.
if (flatCvText.includes("(via ")) {
  errors.push(`parser-safe employer violation: Client or partner name found in employer field using "(via ...)". Client names must go in title parenthetical.`);
}

console.log(JSON.stringify({ 
  ok: errors.length === 0, 
  word_count: wordCount,
  banned_claims_checked: bannedClaims.length,
  errors 
}, null, 2));
