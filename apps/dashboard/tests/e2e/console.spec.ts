import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
test("demo navigation and simulation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("DEMO DATA")).toBeVisible();
  await page.getByRole("button", { name: "Simulate transaction" }).click();
  await expect(
    page.getByText("CAN EXECUTE UNDER CURRENT POLICY"),
  ).toBeVisible();
  await page.getByLabel("Amount", { exact: true }).fill("100");
  await expect(page.getByText("BLOCKED BY POLICY")).toBeVisible();
});
test("overview accessibility and responsive width", async ({ page }) => {
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("policy editor and recovery workflows", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Spending Policies", exact: true })
    .click();
  await page.getByRole("button", { name: "Edit", exact: true }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
  await page.getByLabel("Maximum transfer").fill("4");
  await page.getByRole("button", { name: "Prepare policy change" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Security & Recovery", exact: true })
    .click();
  await page.getByRole("button", { name: "Prepare guard removal" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Confirm preparation" }).click();
  await expect(
    page.getByText("Guard removal payload prepared.", { exact: false }),
  ).toBeVisible();
});
