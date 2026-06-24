import express from 'express';
import cors from 'cors';
import * as fs from 'fs/promises';
import * as path from 'path';
import 'dotenv/config';
import { runScan } from './commands/scan.js';
import { runTailor } from './commands/tailor.js';
import { runAudit } from './commands/audit.js';

let currentScanStatus = "";
const originalLog = console.log;
console.log = function(...args) {
    const msg = args.join(" ");
    if (msg.includes("Phase A: Discover")) currentScanStatus = "Phase 1/3: Reading inbox for new job alerts...";
    else if (msg.includes("Calling Gemini to parse raw emails")) currentScanStatus = "Phase 1/3: Parsing emails with Gemini...";
    else if (msg.includes("Phase B: Enrich")) currentScanStatus = "Phase 2/3: Enriching job descriptions via Playwright (this takes time)...";
    else if (msg.includes("Phase C: Triage-Score")) currentScanStatus = "Phase 3/3: Scoring jobs deterministically...";
    else if (msg.includes("Calling Gemini to perform soft-lane evaluation")) currentScanStatus = "Phase 3/3: Evaluating soft-lane fit with Gemini...";
    
    originalLog.apply(console, args);
};

const app = express();
app.use(cors());
app.use(express.json());

const DATA_DIR = path.join(process.cwd(), 'data', 'local');

// Get enriched jobs
app.get('/api/jobs', async (req, res) => {
    try {
        const jobsPath = path.join(DATA_DIR, 'postings_enriched.json');
        const data = await fs.readFile(jobsPath, 'utf-8');
        res.json(JSON.parse(data));
    } catch (err: any) {
        if (err.code === 'ENOENT') {
            res.json([]);
        } else {
            res.status(500).json({ error: err.message });
        }
    }
});

// Get ranked list markdown and enriched postings
app.get('/api/ranked', async (req, res) => {
    let rankedContent = "";
    try {
        const rankedPath = path.join(DATA_DIR, 'ranked_list.md');
        rankedContent = await fs.readFile(rankedPath, 'utf-8');
    } catch (err: any) {
        if (err.code !== 'ENOENT') {
            console.error("Error reading ranked_list.md:", err);
            // If it's not just "file not found", log the error but proceed with empty content
        }
        // If ENOENT, rankedContent remains ""
    }

    let postings: any[] = [];
    try {
        const jobsPath = path.join(DATA_DIR, 'postings_enriched.json');
        const data = await fs.readFile(jobsPath, 'utf-8');
        postings = JSON.parse(data);
    } catch (err: any) {
        if (err.code !== 'ENOENT') {
            console.error("Error reading postings_enriched.json:", err);
            // If it's not just "file not found", log the error but proceed with empty postings array
        }
        // If ENOENT, postings remains []
    }

    res.json({ content: rankedContent, postings: postings });
});

// Get scan status
app.get('/api/scan-status', (req, res) => {
    res.json({ status: currentScanStatus });
});

// Trigger Scan
app.post('/api/scan', async (req, res) => {
    try {
        currentScanStatus = "Initializing scan...";
        // Assuming runScan now returns the count of new emails found
        const newEmailsFound = await runScan(req.body || {});
        currentScanStatus = "";
        res.json({ success: true, newEmailsFound: newEmailsFound });
    } catch (err: any) {
        currentScanStatus = "";
        res.status(500).json({ error: err.message });
    }
});

// Trigger Tailor
app.post('/api/tailor', async (req, res) => {
    try {
        const { jobId } = req.body;
        if (!jobId) throw new Error("jobId is required");
        await runTailor(jobId);
        res.json({ success: true });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});

// Trigger Audit
app.post('/api/audit', async (req, res) => {
    try {
        const { draftPath } = req.body;
        if (!draftPath) throw new Error("draftPath is required");
        await runAudit(draftPath);
        res.json({ success: true });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});

// Get draft and audit content for a company
app.get('/api/draft', async (req, res) => {
    try {
        const { company } = req.query;
        if (!company || typeof company !== 'string') {
            throw new Error("company query parameter is required");
        }
        const safeCompanyName = company.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        const draftPath = path.join(DATA_DIR, 'drafts', `${safeCompanyName}-draft.md`);
        let content = "";
        try {
            content = await fs.readFile(draftPath, 'utf-8');
        } catch (e) {}
        
        let auditContent = "";
        try {
            const auditPath = path.join(DATA_DIR, 'drafts', `${safeCompanyName}-draft-audit.md`);
            auditContent = await fs.readFile(auditPath, 'utf-8');
        } catch (e) {}

        let enrichmentBlocked = false; // Default value if no job found or property missing
        try {
            const jobsPath = path.join(DATA_DIR, 'postings_enriched.json');
            const data = await fs.readFile(jobsPath, 'utf-8');
            const postings = JSON.parse(data);
            
            // Find the job by exact company match
            const matchingJob = postings.find((job: any) => job.company === company);

            if (matchingJob && typeof matchingJob.enrichment_blocked === 'boolean') {
                enrichmentBlocked = matchingJob.enrichment_blocked;
            }
        } catch (err: any) {
            // If postings_enriched.json doesn't exist or parsing fails,
            // enrichmentBlocked remains its default (false).
            // Log the error for debugging, but don't block the response.
            if (err.code !== 'ENOENT') {
                console.error("Error reading or parsing postings_enriched.json for /api/draft:", err);
            }
        }

        res.json({ 
            draft: content, 
            audit: auditContent, 
            draftPath: path.join('data', 'local', 'drafts', `${safeCompanyName}-draft.md`),
            enrichment_blocked: enrichmentBlocked // Include the new property
        });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, '127.0.0.1', () => {
    console.log(`JobApply API server running on http://127.0.0.1:${PORT}`);
});