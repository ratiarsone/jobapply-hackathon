# Privacy

This tool is built so a job seeker's career data stays theirs.

## What stays private, and how
Your master CV, your targeting, any CV you bring to onboarding, and your credentials live under `local/` and `secrets/` directories that are gitignored. They are never committed and never published. The protection is by directory pattern, not by filename, so it holds for any user and a mistake by one person cannot expose another.

## Local-first
The tool runs on your machine, or in your own Antigravity or Cowork session. There is no server that collects CVs. The deterministic steps are local Node scripts. The only outbound calls you configure are to your own Gmail and to the model provider that powers tailoring, both under your own credentials. For Gmail, note that the required App Password grants full mailbox access; read-only safety is structurally enforced by the local IMAP script using EXAMINE mode and performing exclusively read operations, not by the credential itself.

## No telemetry, no PII in logs
The tool does not phone home. Logs and traces record tool calls and the source of each filled field for your own auditing; they do not ship anywhere, and personal values are not written into committed files.

## No autonomous action
The tool drafts and checks. It never submits an application and never sends a message on your behalf. Three human gates hold: which jobs to pursue, the vetted CV, and the final review before submit. The policy server blocks submission for the agent regardless.

## If you publish your own fork
Keep your master under `local/`. Demo and screen-record on the sample master, never your real CV. The sample master (`master/sample/master-repo.sample.txt`) is strictly fictional by requirement and must never carry real personal data, actual employment history, or specific accuracy rules from a real career. Run the secrets-and-data scan before any push. The fictional sample exists so the tool is fully demonstrable without exposing anyone.
