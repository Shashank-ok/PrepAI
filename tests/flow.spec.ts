import { test, expect } from "@playwright/test";
import { sampleResume, sampleJD } from "../app/engine";
test.use({
  channel: "chrome",
  baseURL: process.env.TEST_URL || "http://127.0.0.1:3210",
});
test("scan, recover, claim, tailor and track", async ({ page }) => {
  test.setTimeout(90000);
  page.on("pageerror", (e) => console.error(e.message));
  const click = async (name: string) =>
    page
      .getByRole("button", { name, exact: true })
      .first()
      .click({ timeout: 6000 });
  await page.goto("/");
  await expect(page.locator(".analyse")).toBeEnabled({ timeout: 30000 });
  await page.screenshot({ path: "test-results/home.png" });
  await click("Paste text");
  await page.getByLabel("Resume text").fill(sampleResume);
  await page.getByLabel("Job description").fill(sampleJD);
  await click("Analyse match");
  await expect(page.locator(".ring")).toBeVisible();
  await page.reload();
  await expect(page.locator(".ring")).toBeVisible();
  await click("Tailor resume");
  await click("New to PrepAI? Create account");
  await page.locator("[name=email]").fill("test" + Date.now() + "@example.com");
  await page.locator("[name=password]").fill("example-1234");
  await click("Create account");
  await click("Save version");
  await expect(page.getByText("New version saved")).toBeVisible();
  const dl = page.waitForEvent("download");
  await click("DOCX");
  const path = await (await dl).path();
  const pdf = await page.pdf();
  await click("Scan History");
  await page.locator(".row").first().click();
  await click("Track job");
  await page.getByLabel("Company").fill("Test Corp");
  await click("Save job");
  await expect(page.locator(".board")).toContainText("Test Corp");
  await page.locator(".board .card").first().click();
  await page
    .locator("form:has([type=datetime-local]) select")
    .first()
    .selectOption("Applied");
  await click("Confirm application");
  await expect(page.locator(".board section").nth(1)).toContainText(
    "Test Corp",
  );
  await click("Resume Builder");
  await click("Build from details");
  await page.getByLabel("Full name").fill("Test Candidate");
  await page.getByLabel("Contact details").fill("test@example.invalid");
  await click("Create draft");
  await expect(page.getByPlaceholder("Resume name")).toHaveValue(
    "Test Candidate resume",
  );
  await click("Resume Analyser");
  await page.locator("[type=file]").setInputFiles({
    name: "resume.docx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    buffer: await (await import("fs/promises")).readFile(path),
  });
  await expect(page.getByLabel("Resume text")).toHaveValue(/Aarav/);

  await page.locator("[type=file]").setInputFiles({
    name: "resume.pdf",
    mimeType: "application/pdf",
    buffer: pdf,
  });
  await expect(page.getByText("resume.pdf")).toBeVisible({ timeout: 10000 });
  await expect(page.getByLabel("Resume text")).toHaveValue(/Aarav/);
});
test("mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".analyse")).toBeEnabled({ timeout: 30000 });
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
});
