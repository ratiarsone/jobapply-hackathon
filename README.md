# JobApply: A Spec-Driven, Skill-Based CV Pipeline

A privacy-first, human-in-the-loop pipeline that automates the job application process from inbox discovery to defensible CV drafting. Built for the Google Agent Development Hackathon.

## ⚠️ The Problem

1. **The Time Sink:** Tailoring a resume to bypass Applicant Tracking Systems (ATS) takes 2-4 hours per job. This turns applying into a rare, high-friction event.
2. **The Hallucination Danger:** Using standard LLM wrappers often results in "hallucinated" skills or inflated claims that immediately collapse during technical interviews.
3. **The Privacy Risk:** Uploading your actual career history, contact information, and target compensation to random SaaS platforms is a severe privacy leak.

## 💡 The Solution

**JobApply** is a completely localized pipeline that lives on your machine. It reads job alerts directly from your inbox using a read-only IMAP script, scrapes the full job descriptions, triages them against your target profile, and drafts highly tailored resumes. 

**Crucially, it is tightly constrained to draw only from your prose Master CV.** To ensure accuracy, the tool enforces strict rules against inventing skills or facts, and runs a dedicated defensibility audit step to catch hallucination or overclaim. This produces a defensible, tailored resume in under 30 seconds. This is achieved through a strict, spec-driven architecture where each "skill" is tightly constrained by specific markdown instructions and invariant rules.

## 🏗️ Architecture: The Three Human Gates

This tool prioritizes accuracy and safety. The scripts do the heavy lifting, but the human retains absolute veto power at three critical gates:

```mermaid
sequenceDiagram
    actor Human
    participant CLI
    participant Discover/Triage Skills
    participant Tailor Skill
    participant Audit Skill
    
    %% Phase 1: Discovery
    CLI->>Discover/Triage Skills: Read IMAP Inbox & Parse
    Discover/Triage Skills->>CLI: Batched job stubs
    CLI->>Discover/Triage Skills: Headless Scraping (Playwright)
    Discover/Triage Skills-->>Human: ranked_list.md (Apply/Consider/Skip)
    
    note over Human,CLI: GATE 1: Human selects a job ID to pursue
    
    %% Phase 2: Tailoring
    Human->>CLI: jobapply tailor <job-id>
    CLI->>Tailor Skill: Load Master CV & Formatting Guide
    Tailor Skill-->>Human: <company>-draft.md
    
    note over Human,CLI: GATE 2: Human triggers the Defensibility Audit
    
    %% Phase 3: Audit
    Human->>CLI: jobapply audit <draft-path>
    CLI->>Audit Skill: Compare Draft vs. Master CV
    Audit Skill-->>Human: Defensibility Note (Flags Overclaims)
    
    note over Human,CLI: GATE 3: Human reviews audit, finalizes, and submits manually.
```

### The Core Skills
- **Discovery (`scan`)**: A robust tool that uses safe `IMAP EXAMINE` mode to pull job alerts, bypasses anti-scraping walls using a headless Playwright browser, and uses Gemini to score the role against your targeting criteria.
- **Tailor (`tailor`)**: Merges the specific Job Description, your `Master CV`, and a strict `Formatting Guide` to draft the customized markdown CV using `gemini-2.5-pro`.
- **Audit (`audit`)**: Acts as a red-team reviewer. It compares the tailored draft against the Master CV and enforces "Locked Traps" (e.g., preventing the AI from attaching 15 years of experience to a technology that only existed for 3 years).

## 🚀 Setup & Installation

Because privacy is the default, all local data is gitignored. We have provided fictional sample data so you can test the pipeline safely.

1. **Clone the repository:**
   ```bash
   git clone https://github.com/[your-username]/jobapply-hackathon.git
   cd jobapply-hackathon
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment:**
   Copy the example environment file and fill in your Gemini API key.
   ```bash
   cp .env.example .env
   ```
   *Note: Ensure `MASTER_PATH` in your `.env` points to `./master/sample/master-repo.sample.txt` to use the fictional candidate profile.*

## 💻 Usage

Run the workflow sequentially:

1. **Discover & Triage**
   ```bash
   npx tsx src/cli.ts scan
   ```
   *Outputs a `ranked_list.md` with job scores.*

2. **Tailor**
   ```bash
   npx tsx src/cli.ts tailor <job-id>
   ```
   *Drafts the resume for the specific job and saves it to `data/local/drafts/`.*

3. **Audit**
   ```bash
   npx tsx src/cli.ts audit <path-to-draft>
   ```
   *Generates a defensibility note flagging any potential overclaims or tone issues.*

## 🔒 Security & Privacy

- **No SaaS Uploads**: The LLM calls are routed directly to Gemini API. Your data is not stored in a centralized database.
- **Read-Only Inbox**: The discovery tool forces IMAP `EXAMINE` mode, ensuring emails cannot be deleted or marked as read.
- **`.gitignore` Enforcement**: The repository structure mathematically prevents the accidental commit of any file within the `/local/` or `secrets/` directories.
