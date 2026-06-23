/**
 * imap-reader.ts
 * 
 * IMPLEMENTATION COMMENT (Agent & Tool Use):
 * This script connects to Gmail via IMAP, opens the job-alerts label in EXAMINE (read-only) mode, 
 * and fetches new emails based on UID state tracking. It outputs raw email text as a JSON array 
 * for the LLM to process. 
 * 
 * Security Note: The App Password grants full mailbox access. Read-only safety is structurally 
 * enforced by explicitly using `client.getMailboxLock(path, { readOnly: true })` (IMAP EXAMINE mode) 
 * and performing only read operations, NOT by the credential itself.
 */

import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import 'dotenv/config'; // automatically loads .env into process.env

// Config
const STATE_FILE = path.join(process.cwd(), 'data', 'local', 'last_uid.json');
const TARGET_LABEL = 'job-alerts';

async function main() {
    const account = process.env.GMAIL_ACCOUNT;
    const password = process.env.GMAIL_APP_PASSWORD;

    if (!account || !password) {
        console.error("ERROR: Missing GMAIL_ACCOUNT or GMAIL_APP_PASSWORD in environment.");
        console.error("Please configure your .env file or secrets/ directory.");
        process.exit(1);
    }

    // Initialize state directory
    await fs.mkdir(path.dirname(STATE_FILE), { recursive: true });

    let lastUid = 0;
    try {
        const stateData = await fs.readFile(STATE_FILE, 'utf-8');
        const parsed = JSON.parse(stateData);
        if (parsed && typeof parsed.lastUid === 'number') {
            lastUid = parsed.lastUid;
        }
    } catch (err) {
        // file doesn't exist or invalid, lastUid remains 0
    }

    const client = new ImapFlow({
        host: 'imap.gmail.com',
        port: 993,
        secure: true,
        auth: {
            user: account,
            pass: password
        },
        logger: false // Suppress verbose library logs to keep stdout clean for the agent
    });

    try {
        await client.connect();

        // Find the right folder path for the label
        let targetPath = null;
        const folders = [];
        const boxList = await client.list();
        for (const box of boxList) {
            folders.push(box.path);
            // Gmail labels appear exactly as their string name (e.g. "job-alerts"),
            // sometimes nested if it's a child label. Matching exactly or by substring covers it.
            if (box.name.toLowerCase() === TARGET_LABEL.toLowerCase() || 
                box.path.toLowerCase().includes(TARGET_LABEL.toLowerCase())) {
                targetPath = box.path;
                break;
            }
        }

        if (!targetPath) {
            console.error(`ERROR: Could not find a folder or label matching '${TARGET_LABEL}'.`);
            console.error(`Available folders:\n  - ${folders.join('\n  - ')}`);
            process.exit(1);
        }

        // EXAMINE MODE: readOnly guarantees no flags are modified.
        const lock = await client.getMailboxLock(targetPath, { readOnly: true });
        
        try {
            // Determine search criteria
            let searchCriteria;
            if (lastUid > 0) {
                // Fetch only messages with UID greater than the last processed UID
                searchCriteria = { uid: `${lastUid + 1}:*` };
            } else {
                // First run. Check if --since flag is provided.
                const sinceArgIndex = process.argv.indexOf('--since');
                if (sinceArgIndex !== -1 && process.argv.length > sinceArgIndex + 1) {
                    const days = parseInt(process.argv[sinceArgIndex + 1].replace('d', ''), 10);
                    const sinceDate = new Date(Date.now() - (days * 24 * 60 * 60 * 1000));
                    searchCriteria = { since: sinceDate };
                } else {
                    // Default to today
                    searchCriteria = { since: new Date() };
                }
            }

            const rawEmails = [];
            let maxObservedUid = lastUid;

            // Catch the case where the mailbox is empty or search is invalid
            try {
                // Fetch message source and UID
                for await (const message of client.fetch(searchCriteria, { source: true, uid: true })) {
                    // Since uid: `${lastUid + 1}:*` is inclusive of both ends, sometimes servers 
                    // return the last message if nothing higher exists. Strictly filter > lastUid.
                    if (message.uid <= lastUid) continue;

                    if (message.uid > maxObservedUid) {
                        maxObservedUid = message.uid;
                    }
                    
                    const parsed = await simpleParser(message.source);
                    // Prioritize plaintext body. If only HTML exists, it's rough but the LLM can usually parse it.
                    const textContent = parsed.text || parsed.textAsHtml || parsed.html || "";
                    
                    rawEmails.push({
                        uid: message.uid,
                        subject: parsed.subject,
                        date: parsed.date,
                        from: parsed.from?.text,
                        body: textContent.trim()
                    });
                }
            } catch (fetchErr: any) {
                // imapflow throws an error if search returns nothing.
                if (!fetchErr.message.toLowerCase().includes('nothing')) {
                    throw fetchErr; // Re-throw actual errors (e.g. connection drops, timeouts)
                }
            }

            // Update state
            if (maxObservedUid > lastUid) {
                await fs.writeFile(STATE_FILE, JSON.stringify({ lastUid: maxObservedUid }, null, 2), 'utf-8');
            }

            // Output JSON for the agent to parse natively
            console.log(JSON.stringify({
                fetched_count: rawEmails.length,
                updated_last_uid: maxObservedUid,
                emails: rawEmails
            }, null, 2));

        } finally {
            lock.release();
        }
    } catch (err: any) {
        console.error("IMAP Connection/Execution Error:", err.message);
        process.exit(1);
    } finally {
        await client.logout();
    }
}

main().catch(err => {
    console.error("Fatal error:", err);
    process.exit(1);
});
