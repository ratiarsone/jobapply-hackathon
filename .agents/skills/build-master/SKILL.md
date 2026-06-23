---
name: build-master
description: Drafts a master CV repository from a user-provided CV in master/local/. It maps the CV to the template structure, flags items requiring user verification, and writes the draft back to master/local/ without certifying any facts.
---

# Build Master

Input: A user-provided CV placed under `master/local/`.
Output: A drafted prose master repository saved in `master/local/` following the `master/template/master-template.md` structure.

This skill initiates a new user into the system by helping them build their source-of-truth master.

## Rules
- **NEVER certify a fact.** The agent cannot know if a claim is defensible in an interview. Flag every metric, date, and claim with a note asking the user to verify its accuracy.
- Follow the `master/template/master-template.md` structure precisely (Change log, Critical Accuracy Rules, Parser-safe nomenclature, Profile variants, Professional experience, Skills repository, Education, Banned claims).
- Save the draft as `master/local/Master_Draft.md` (or a similar name).
- Tell the user to manually review the draft, verify all facts, and update their `.env` to set `MASTER_PATH` to this file.
- The tool stops after drafting. The user must manually take over.
