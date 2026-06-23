// score.mjs: deterministic hard-signal scoring + dedupe. The soft lane match is done by the model.
//
// IMPLEMENTATION COMMENT (Agent & Tool Use):
// This script is called by the `triage-score` skill agent. The agent uses this tool to 
// quickly compute deterministic scores and deduplicate job postings before doing its own 
// soft-lane evaluation. The engine is preference-free and relies entirely on SEARCH_CRITERIA_PATH.
//
// Usage: node score.mjs postings.json

import { readFileSync } from "node:fs";
import * as yaml from "js-yaml";

function loadYaml(p) {
  const content = readFileSync(p, "utf8");
  if (p.endsWith(".json")) return JSON.parse(content);
  return yaml.load(content) || { base_score: 50, hard_rules: [] };
}

function hashId(p) {
  const s = `${(p.title||"").toLowerCase()}|${(p.company||"").toLowerCase()}`;
  let h = 0; for (const c of s) h = (h*31 + c.charCodeAt(0)) | 0;
  return "p" + (h >>> 0).toString(36);
}

function scoreOne(p, criteria) {
  let base = criteria.base_score != null ? criteria.base_score : 50;
  const reasons = [];
  
  if (criteria.hard_rules && Array.isArray(criteria.hard_rules)) {
    for (const rule of criteria.hard_rules) {
      let matched = false;
      let fieldValue = "";
      
      if (rule.fields && Array.isArray(rule.fields)) {
        fieldValue = rule.fields.map(f => p[f] === undefined ? "" : p[f]).join(" ");
      } else if (rule.field) {
        fieldValue = p[rule.field] === undefined ? "" : p[rule.field];
      }

      if (rule.pattern && typeof fieldValue === "string") {
        try {
          const regex = new RegExp(rule.pattern, "i");
          if (regex.test(fieldValue)) {
            matched = true;
          }
        } catch (e) {
          // ignore invalid regex
        }
      } else if (rule.condition && typeof fieldValue === "number") {
        try {
          const evalCondition = new Function('value', `return value ${rule.condition};`);
          if (evalCondition(fieldValue)) {
            matched = true;
          }
        } catch (e) {
          // ignore eval error
        }
      }

      if (matched) {
        base += rule.weight;
        reasons.push(rule.name);
      }
    }
  }

  const compKnown = p.comp && (p.comp.min != null || p.comp.max != null);
  const compNote = compKnown ? "comp present" : "comp unknown (not invented)";

  return {
    id: p.id || hashId(p),
    title: p.title, company: p.company,
    hard_score: Math.max(0, Math.min(100, base)),
    hard_reasons: reasons,
    comp_note: compNote,
    needs_model: "lane match + final one-line why",
  };
}

function dedupe(postings) {
  const byId = new Map();
  for (const p of postings) {
    const id = p.id || hashId(p);
    if (byId.has(id)) {
      const ex = byId.get(id);
      ex.sources = [...new Set([...(ex.sources||[]), ...(p.sources||[]), p.url].filter(Boolean))];
    } else byId.set(id, { ...p, id, sources: [...new Set([...(p.sources||[]), p.url].filter(Boolean))] });
  }
  return [...byId.values()];
}

const [, , postingsPath] = process.argv;
if (!postingsPath) { console.error("usage: node score.mjs postings.json"); process.exit(1); }
const postings = JSON.parse(readFileSync(postingsPath, "utf8"));
const criteriaPath = process.env.SEARCH_CRITERIA_PATH || "data/search-criteria.sample.yaml";
const criteria = loadYaml(criteriaPath);
const deduped = dedupe(Array.isArray(postings) ? postings : [postings]);
const scored = deduped.map((p) => scoreOne(p, criteria)).sort((a, b) => b.hard_score - a.hard_score);
console.log(JSON.stringify({ count_in: (Array.isArray(postings)?postings.length:1), count_after_dedupe: deduped.length, scored }, null, 2));
