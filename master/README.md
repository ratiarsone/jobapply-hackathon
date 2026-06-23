# master

The source of truth for a CV is the user's own master, plus a formatting guide. This tool is multi-user, so "the master" means whoever is running it, not any one person.

## The model
- `template/master-template.md`: the empty structure and how to fill it. A new user starts here.
- `sample/master-repo.sample.txt`: a fictional candidate in the same shape. The public repo, tests, and any demo or video use this. The tool runs end to end on it with no credentials.
- `local/`: where a real master lives. Gitignored, private, never published. Each user puts their own here and points `MASTER_PATH` at it.
- `CV_FORMATTING_PROMPT_v3.md`: the formatting and process methodology (structure, parser-safe employer fields, Jobscan loop, Workday audit). Holds no personal facts by design, so it is shared. A user can swap in their own.

Build inputs are always two: a master (facts) and the formatting guide (structure). Read the master's Critical Accuracy Rules before every build. `data/master-repo.yaml` is retired; facts come from the prose master, never from YAML.

## Privacy
A master holds contact details, comp targeting, named people, and candid notes. It must never enter git or go public. The `local/` directories enforce that by pattern. See `PRIVACY.md`.
