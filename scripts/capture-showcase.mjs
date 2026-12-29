import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const url = process.env.SHOWCASE_URL;
if (!url || !["localhost", "127.0.0.1"].includes(new URL(url).hostname)) {
  throw Error("Set SHOWCASE_URL to the local dashboard URL");
}
const require = createRequire(
  new URL("../apps/dashboard/package.json", import.meta.url),
);
const { chromium } = require("@playwright/test");
await mkdir("docs/screenshots", { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1100 },
  });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.getByText("DEMO DATA").waitFor();
  for (const [name, file] of [
    ["Overview", "overview"],
    ["Spending Policies", "spending-policies"],
    ["Transaction Simulator", "transaction-simulator"],
    ["Activity", "activity"],
  ]) {
    await page.getByRole("button", { name, exact: true }).click();
    await page.waitForTimeout(1200);
    await page.screenshot({
      path: `docs/screenshots/${file}.png`,
      fullPage: true,
    });
  }
} finally {
  await browser.close();
}
