import { chromium } from 'playwright';
import * as path from 'path';

const outDir = '/Users/macintosh/.gemini/antigravity-ide/brain/90e73df1-1ba1-4a4c-a497-14918aee61a5/';

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  try {
    console.log("Loading dashboard...");
    await page.goto('http://localhost:5173');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(outDir, '01_dashboard.png') });

    // 1. Scan with no new emails
    console.log("Mocking zero emails scan...");
    await page.route('**/api/scan', async route => {
      await route.fulfill({ status: 200, json: { success: true, newEmailsFound: 0 } });
    });
    await page.click('button:has-text("Scan Inbox")');
    await page.waitForSelector('text=No new job alerts found since last check', { timeout: 15000 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(outDir, '02_scan_no_emails.png') });
    await page.unroute('**/api/scan');

    // 2. Real scan to get ranked list
    console.log("Running real scan...");
    await page.click('button:has-text("Scan Inbox")');
    // Wait for the ranked list to appear
    await page.waitForSelector('text=Ranked Triage List', { timeout: 15000 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(outDir, '03_ranked_list.png') });

    // 3. Tailor on LinkedIn/blocked job
    console.log("Mocking blocked enrichment tailor...");
    await page.route('**/api/tailor', async route => {
      await route.fulfill({ status: 200, json: { success: true } });
    });
    await page.route('**/api/draft?*', async route => {
      await route.fulfill({ status: 200, json: { enrichment_blocked: true, draft: "This is a mock draft generated purely from the limited email stub content. No full JD was available because the job board blocked the automated extraction request." } });
    });
    
    await page.fill('input[placeholder="Enter Company Name to Tailor..."]', 'LinkedInTest');
    await page.click('button:has-text("Tailor Resume")');
    await page.waitForSelector('text=Full description blocked by platform', { timeout: 15000 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(outDir, '04_tailor_blocked.png') });
    await page.unroute('**/api/tailor');
    await page.unroute('**/api/draft?*');

    // 4. Real tailor on a real job
    console.log("Running real tailor on Red Ventures...");
    await page.click('button:has-text("Back to Dashboard")');
    await page.waitForTimeout(1000);
    
    await page.fill('input[placeholder="Enter Company Name to Tailor..."]', 'Red Ventures');
    await page.click('button:has-text("Tailor Resume")');
    // Wait for the text to appear
    await page.waitForSelector('text=Draft Requires Defensibility Audit', { timeout: 90000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(outDir, '05_tailor_redventures.png') });

    // 5. Audit
    console.log("Running audit...");
    await page.click('button:has-text("Run Defensibility Audit")');
    // Wait for the Approve button to indicate the audit view has loaded
    await page.waitForSelector('text=Approve & Finalize (Gate 3)', { timeout: 45000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(outDir, '06_audit_result.png') });
  } catch (err) {
    console.error("Error during playwright run:", err);
  } finally {
    await browser.close();
    console.log("Done!");
  }
}

run().catch(console.error);
