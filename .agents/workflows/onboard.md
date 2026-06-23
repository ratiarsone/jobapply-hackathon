# Onboarding Workflow

**Trigger:** `/onboard`

**Description:** Helps a new user establish their master repository from an existing CV.

**Steps:**
1. Ask the user for the path to the CV they placed in `master/local/` (e.g., `master/local/my-old-cv.pdf` or `.txt`).
2. Run the `build-master` skill on that document.
3. The skill will read the document and create a draft master in `master/local/`.
4. Instruct the user to review the generated draft, manually verify the flagged facts, and set `MASTER_PATH` in their `.env` file to point to the new master file.
