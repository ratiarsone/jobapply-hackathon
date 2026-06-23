# Master repository template

Copy this into your own master file, fill it with your real, verifiable career facts, and save it under `master/local/` (which is gitignored, so it stays private). The tool reads your master from the path set in `.env` (`MASTER_PATH`). Until you set that, the tool runs on the fictional `master/sample/master-repo.sample.txt`.

Rule of the system: every line of any tailored CV comes from this file. The tool selects, reorders, and tunes wording to a job, but it never invents a fact. Inflated claims fail in interviews. So the master is the one thing that must be true.

## How to fill it
Write only what you can defend in an interview with a named example. If you cannot name the example, leave it out. Put numbers only where you can stand behind them.

## Sections

### Change log
Date each revision and note what you verified or corrected. This is how the master stays trustworthy over time.

### Critical Accuracy Rules
The list of things that must never appear, in your own case. Examples of the kind of rule that belongs here: a metric that belongs to one employer and must not be attached to another, a title you must not inflate, a certification that lapsed and must show its year, a skill you have conceptual but not production depth in. Each rule is a hard constraint the defensibility audit enforces.

### Parser-safe nomenclature
For any work done through a consultancy or agency for a client: the real employer goes in the employer field, the client goes in the job title as "(Client Engagement)". Workday autofill takes the employer field literally and will create phantom employers otherwise. Never let a client or a function name sit in the employer field.

### Profile variants
A few one-paragraph summaries, each aimed at a different role type you target. The years claim equals your visible career span for that variant, never more. Keep each defensible.

### Professional experience
One entry per role. Title, real employer, city, dates as Month YYYY. Bullets that lead with an ownership verb and carry at least one verified metric. Mark anything that should be omitted on senior or specialized CVs.

### Skills repository
Group your skills into clusters. Every listed skill must map to nameable evidence somewhere in this file. Keep a short note for any skill where your depth is conceptual rather than production, so you are ready for a probing question.

### Education and credentials
Degrees, certifications, clearances. Use "expected <date>" for in-progress items. Never write a credential as complete before it is.

### Banned claims
The explicit list of false or overstated phrasings to never produce, in your own case. The lint script and the defensibility audit both check against this list, so be specific.
