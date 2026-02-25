import { chromium } from "@playwright/test";

const BASE = "http://localhost:5199";
const SCREENSHOT_DIR = "/tmp/sotu-screenshots";

const routes = [
  { path: "/", name: "01-home", waitFor: 6000 },
  { path: "/shape", name: "02-shape", waitFor: 8000 },
  { path: "/river", name: "03-river", waitFor: 8000 },
  { path: "/map", name: "04-map", waitFor: 8000 },
  { path: "/web", name: "05-web", waitFor: 8000 },
  { path: "/stats", name: "06-stats", waitFor: 6000 },
  { path: "/compare", name: "07-compare", waitFor: 4000 },
  { path: "/data", name: "08-data", waitFor: 3000 },
  { path: "/speech/2024-joseph-r-biden-jr", name: "09-speech-detail", waitFor: 5000 },
  { path: "/speech/1861-abraham-lincoln", name: "10-speech-lincoln", waitFor: 5000 },
];

async function run() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });

  const errors = [];
  const consoleErrors = [];

  for (const route of routes) {
    console.log(`\n--- Capturing: ${route.name} (${route.path}) ---`);
    const page = await context.newPage();

    // Collect console errors
    const pageErrors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        pageErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    try {
      const response = await page.goto(`${BASE}${route.path}`, {
        waitUntil: "networkidle",
        timeout: 30000,
      });

      // Wait extra time for D3 animations to render
      await page.waitForTimeout(route.waitFor);

      const status = response?.status();
      console.log(`  HTTP status: ${status}`);

      // Take full page screenshot
      await page.screenshot({
        path: `${SCREENSHOT_DIR}/${route.name}.png`,
        fullPage: true,
      });
      console.log(`  Screenshot saved: ${route.name}.png`);

      // Also take viewport-only screenshot for above-the-fold view
      await page.screenshot({
        path: `${SCREENSHOT_DIR}/${route.name}-viewport.png`,
        fullPage: false,
      });

      // Check for visible error states
      const errorElements = await page.$$eval(
        '[class*="error" i], [class*="Error" i]',
        (els) => els.map((e) => e.textContent?.trim()).filter(Boolean)
      );
      if (errorElements.length > 0) {
        console.log(`  Visible errors: ${JSON.stringify(errorElements)}`);
        errors.push({ route: route.path, errorElements });
      }

      // Check if main content rendered (not just empty/loading)
      const bodyText = await page.evaluate(() => document.body.innerText);
      const wordCount = bodyText.split(/\s+/).filter(Boolean).length;
      console.log(`  Body word count: ${wordCount}`);

      if (wordCount < 10) {
        console.log(`  WARNING: Very little content rendered`);
        errors.push({ route: route.path, issue: "minimal content rendered" });
      }

      // Check for SVG/Canvas elements (visualization pages)
      const svgCount = await page.$$eval("svg", (els) => els.length);
      const canvasCount = await page.$$eval("canvas", (els) => els.length);
      console.log(`  SVG elements: ${svgCount}, Canvas elements: ${canvasCount}`);

      // Check for broken images
      const brokenImages = await page.$$eval("img", (imgs) =>
        imgs
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.src)
      );
      if (brokenImages.length > 0) {
        console.log(`  Broken images: ${JSON.stringify(brokenImages)}`);
        errors.push({ route: route.path, brokenImages });
      }

      if (pageErrors.length > 0) {
        console.log(`  Console errors: ${pageErrors.length}`);
        for (const e of pageErrors.slice(0, 3)) {
          console.log(`    - ${e.substring(0, 200)}`);
        }
        consoleErrors.push({ route: route.path, errors: pageErrors });
      }
    } catch (err) {
      console.log(`  NAVIGATION ERROR: ${err.message}`);
      errors.push({ route: route.path, navigationError: err.message });
    }

    await page.close();
  }

  // Summary
  console.log("\n\n========== AUDIT SUMMARY ==========");
  console.log(`Routes tested: ${routes.length}`);
  console.log(`Routes with issues: ${errors.length}`);
  console.log(`Routes with console errors: ${consoleErrors.length}`);

  if (errors.length > 0) {
    console.log("\nISSUES:");
    for (const e of errors) {
      console.log(`  ${e.route}: ${JSON.stringify(e)}`);
    }
  }

  if (consoleErrors.length > 0) {
    console.log("\nCONSOLE ERRORS:");
    for (const ce of consoleErrors) {
      console.log(`  ${ce.route}: ${ce.errors.length} error(s)`);
      for (const e of ce.errors.slice(0, 3)) {
        console.log(`    - ${e.substring(0, 200)}`);
      }
    }
  }

  await browser.close();
}

run().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
