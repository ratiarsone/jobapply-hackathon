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

    console.log("Running real scan...");
    await page.click('button:has-text("Scan Inbox")');
    await page.waitForSelector('text=Ranked Triage List', { timeout: 15000 });
    await page.waitForTimeout(1000);

    // Scroll to Procurify
    console.log("Scrolling to Procurify...");
    try {
      await page.locator('text=Procurify').scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
    } catch (e) {
      console.log("Could not find Procurify, scrolling to bottom");
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(500);
    }

    await page.screenshot({ path: path.join(outDir, '03_ranked_list_scrolled.png') });

  } catch (err) {
    console.error("Error during playwright run:", err);
  } finally {
    await browser.close();
    console.log("Done!");
  }
}

run().catch(console.error);
