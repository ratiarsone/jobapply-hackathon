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
    
    // Jump straight to tailor
    await page.fill('input[placeholder="Enter Company Name to Tailor..."]', 'Mozilla');
    await page.click('button:has-text("Tailor Resume")');
    await page.waitForSelector('text=Draft Requires Defensibility Audit', { timeout: 60000 });
    
    // Audit
    console.log("Running audit...");
    await page.click('button:has-text("Run Defensibility Audit")');
    await page.waitForSelector('text=Approve & Finalize', { timeout: 120000 });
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
