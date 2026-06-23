---
name: resume-render
description: Turn a tailored-resume selection into a formatted PDF or Word resume, enforcing the accuracy invariants first. Use whenever a tailored selection needs to become a document, the user asks to render, format, or produce a resume file, or after tailor-resume runs. It resolves the selection against the master and refuses to render if an invariant fails. Reuses the existing render pipeline (ReportLab, docx, LibreOffice).
---

# Resume render

Input: a tailored-resume text draft and the prose master at `MASTER_PATH`.
Output: a two-page PDF or Word resume.

This skill runs `scripts/resolve.mjs` as a linter on the drafted CV text to enforce invariants, and then hands the text to the existing render pipeline. It does not reinvent the styling.

## The invariants, checked by `scripts/resolve.mjs` before anything renders
1. The ATS Company field leads with the real employer; client names appear in the description only (parser-safe rule).
2. All dates are in Month YYYY format (parser-safe rule).
3. The resume fits within the word count limit.
4. The banned-claims scan finds none of the locked banned claims extracted from the prose master.

If any check fails, stop and report which one. Do not render around it.

## Procedure
1. `node scripts/resolve.mjs <cv-draft.txt>` to lint the text. (It automatically reads MASTER_PATH from the environment to load banned claims).
2. If it returns ok, pass the text to the render pipeline (ReportLab for PDF, the docx library for Word, then LibreOffice to convert, pdftoppm to verify visually).
3. If it returns errors, surface them. The most common is a parser-safe violation or a banned claim.

## Note
The render styling lives in the existing pipeline, not here. This skill's job is correctness: only master content, two pages, locked rules, no banned claims.
