import { test, expect } from "@playwright/test";
import { sampleResume, sampleJD } from "../app/engine";
test.use({
  channel: "chrome",
  baseURL: process.env.TEST_URL || "http://127.0.0.1:3210",
});
test("scan, recover, claim, tailor and track", async ({ page }) => {
  test.setTimeout(90000);
  page.on("pageerror", (e) => console.error(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 250));
  });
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
  await page.getByLabel("GitHub").fill("https://github.com/example");
  await page.getByLabel("LinkedIn").fill("https://www.linkedin.com/in/example");
  await page.getByLabel("LeetCode").fill("https://leetcode.com/u/example/");
  await click("Use these details");
  await click("Save version");
  await expect(page.getByText("New version saved")).toBeVisible();
  const dl = page.waitForEvent("download");
  await click("DOCX");
  const download = await dl;
  await download.saveAs("test-results/sample.docx");
  const path = await download.path();
  const directPDF = async (file: string) => {
    const pending = page.waitForEvent("download");
    await click("Download PDF");
    const downloaded = await pending;
    await downloaded.saveAs("test-results/" + file + ".pdf");
    return (await import("fs/promises")).readFile(await downloaded.path());
  };
  const pdf = await directPDF("resume");
  for (const uri of [
    "https://github.com/example",
    "https://www.linkedin.com/in/example",
    "https://leetcode.com/u/example/",
    "mailto:aarav@example.com",
    "tel:+919000000000",
  ])
    expect(pdf.toString("latin1")).toContain("/URI (" + uri + ")");
  await expect(
    page.locator('.pageFrame a[href="https://github.com/example"]').first(),
  ).toBeVisible();
  const countPages = (buffer: Buffer) =>
    buffer.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length;
  expect(countPages(pdf)).toBe(1);
  await page
    .locator(".pageFrame")
    .screenshot({ path: "test-results/resume.png" });
  const showcase = `Aarav Mehta
Software Engineer
Bengaluru, India • aarav@example.com • +91 90000 00000

Experience
Software Engineer
Example Labs
Mar 2023 – Present | Bengaluru
- Tech used: Java, Spring Boot, Redis, PostgreSQL
- Built REST APIs for an order management system used by 12,000 merchants.
- Reduced query latency by 32% by indexing payment records and caching the most frequent requests.
- Migrated deployments to Docker and added integration tests to the release pipeline.

Software Engineering Intern | Sample Systems | Apr 2022 – Aug 2022 | Remote
- Implemented a React dashboard for customer support teams to track incidents by region.
- Cut the time spent preparing reports by 40% with Python scripts.

Technical Skills
Languages: Java, Python, TypeScript, SQL
Frameworks: Spring Boot, React, Node.js
Databases: PostgreSQL, Redis, MongoDB
Tools: Git, AWS, Docker, Kubernetes

Achievements
Won first place in a college hackathon with a team of four.
Solved 500+ data structures and algorithms problems.

Education
B.Tech (CSE) · 8.6 CGPA
Example University, Bengaluru
2019 – 2023

Higher Secondary · 92%
Example Public School
2019

Projects
Transit Insights | https://example.org/transit
- Tech used: React, TypeScript, PostgreSQL
- Designed a live view of delays across 24 bus routes using real-time arrival data.
- Built filters for route, stop and time of day to help planners identify recurring bottlenecks.

Notes & Search
https://github.com/example/search_app
- Developed full-text search across 10,000 documents using PostgreSQL.
- Added keyboard navigation and offline sync for saved results.

Deployment Monitor
- Tech used: Java, Docker, AWS
- Built a status dashboard for 18 services with automatic alerts for failed deployments.`;
  await page.locator(".edit").fill(showcase);
  expect(countPages(await directPDF("showcase"))).toBe(1);
  await click("Enlarge preview");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  const source = page.waitForEvent("download");
  await click("LaTeX (.tex)");
  await (await source).saveAs("test-results/showcase.tex");
  const tex = await (
    await import("fs/promises")
  ).readFile("test-results/showcase.tex", "utf8");
  expect(tex).toContain("\\cvbullet{");
  expect(tex).toContain("Notes \\& Search");
  expect(tex).toContain("32\\%");
  const cvDownload = page.waitForEvent("download");
  await click("DOCX");
  await (await cvDownload).saveAs("test-results/showcase.docx");
  const dense =
    sampleResume +
    "\n" +
    "- Improved indexing for 200 reports using PostgreSQL and Java services.\n".repeat(
      39,
    );
  await page.locator(".edit").fill(dense);
  await expect(page.locator(".pageNote")).toContainText("Fits one");
  const denseDownload = page.waitForEvent("download");
  await click("DOCX");
  await (await denseDownload).saveAs("test-results/dense.docx");
  expect(countPages(await directPDF("dense"))).toBe(1);
  await page.locator(".edit").fill(dense.repeat(3));
  await expect(page.locator(".pageNote")).toContainText("pages.");
  expect(countPages(await directPDF("long"))).toBeGreaterThan(1);
  await page.locator(".edit").fill(sampleResume);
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
  await click("Build from scratch");
  await page.getByLabel("Full name").fill("Test Candidate");
  await page.getByLabel("Email", { exact: true }).fill("test@example.invalid");
  await page.getByLabel("Phone", { exact: true }).fill("+91 90000 00000");
  await page.getByLabel("Target role").fill("Software Engineer");
  await page.getByLabel("Location").fill("Bengaluru, India");
  await page.getByLabel("GitHub").fill("https://github.com/example");
  await page.getByLabel("LinkedIn").fill("https://www.linkedin.com/in/example");
  await page.getByLabel("LeetCode").fill("https://leetcode.com/u/example/");
  await page
    .getByLabel("Experience", { exact: true })
    .fill("Developer at Example Labs\n- Built an API for sales records");
  await page
    .getByLabel("Education", { exact: true })
    .fill("B.Tech in Computer Science\nExample University");
  await page
    .getByLabel("Projects", { exact: true })
    .fill("Data analysis dashboard\n- Implemented SQL report generation");
  await click("Create draft");
  await directPDF("scratch");
  await expect(page.getByPlaceholder("Resume name")).toHaveValue(
    "Test Candidate resume",
  );
  await page.route("**/api/jobs", (route) =>
    route.fulfill({
      json: Array.from({ length: 75 }, (_, i) => ({
        title:
          i === 74
            ? "Data Engineer-Data Platforms-Databricks at IBM"
            : "Developer",
        company: "Demo " + i,
        city: "Pune",
        source: "Company careers",
        description:
          i === 74
            ? "Java developer using Spring Boot and PostgreSQL for services. ".repeat(
                6,
              )
            : "Develop applications in Python, Django and Azure for clients",
        url: "https://example.org/job/" + i,
      })),
    }),
  );
  await click("Find Jobs");
  await click("Search");
  await expect(page.locator(".form > div.row").first()).toContainText(
    "Demo 74",
  );
  const first = page.locator(".jobRow").first();
  await first.locator("summary").click();
  for (const width of [1440, 820, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const xs = await page
      .locator(".jobActions")
      .evaluateAll((nodes) => nodes.map((x) => x.getBoundingClientRect().left));
    expect(new Set(xs).size).toBe(1);
    expect(
      await first
        .locator("button")
        .evaluateAll((nodes) =>
          nodes.every(
            (el) =>
              el.scrollWidth <= el.clientWidth &&
              getComputedStyle(el).whiteSpace === "nowrap",
          ),
        ),
    ).toBe(true);
    await first.screenshot({ path: "test-results/row-" + width + ".png" });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await first.getByRole("button", { name: "Scan", exact: true }).click();
  await expect(page.getByLabel("Job description")).toHaveValue(/Databricks/);
  await click("Find Jobs");
  await first.getByRole("button", { name: "Save job", exact: true }).click();
  await expect(page.getByLabel("Company")).toHaveValue("Demo 74");
  await page.keyboard.press("Escape");
  await page.getByText("Add listings from job alerts").click();
  await page
    .getByLabel("Job listings")
    .fill(
      "Developer\nExample Tech\nPune\nJava developer working with Spring Boot and PostgreSQL.\nhttps://www.naukri.com/job-listings-developer-123",
    );
  await click("Search");
  await page.getByLabel("Filter by job source").selectOption("Naukri");
  await expect(page.locator(".form > div.row").first()).toContainText(
    "Example Tech",
  );
  await click("Resume Analyser");
  await page.locator("[type=file]").setInputFiles({
    name: "resume.docx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    buffer: await (await import("fs/promises")).readFile(path),
  });
  await expect(page.getByLabel("Resume text")).toHaveValue(/Aarav/);
  await page.locator("[type=file]").setInputFiles("test-results/showcase.pdf");
  await expect(page.getByLabel("Resume text")).toHaveValue(
    /https:\/\/example\.org\/transit/,
  );
  await expect(page.getByLabel("Resume text")).toHaveValue(
    /github\.com\/example\/search_app/,
  );
  await expect(page.getByLabel("Resume text")).toHaveValue(
    /github\.com\/example/,
  );

  await page.locator("[type=file]").setInputFiles({
    name: "resume.pdf",
    mimeType: "application/pdf",
    buffer: pdf,
  });
  await expect(page.getByText("resume.pdf")).toBeVisible({ timeout: 10000 });
  await expect(page.getByLabel("Resume text")).toHaveValue(/Aarav/);
  await expect(page.getByLabel("Resume text")).toHaveValue(
    /linkedin\.com\/in\/example/,
  );
  await expect(page.getByLabel("Resume text")).not.toHaveValue(
    /onrender\.com|PrepAI/,
  );
});
test("mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".analyse")).toBeEnabled({ timeout: 30000 });
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
});
