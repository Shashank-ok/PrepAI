import { test } from "node:test";
import assert from "node:assert/strict";
import { detected, readProfiles, structure, styled } from "../app/resume.ts";
test("format a pasted CV without losing role boundaries, dates or wrapped bullets", () => {
  const cv = structure(
    "Candidate\nExperience\nEngineer at Example Labs\nJan 2024 – Present | Pune\n- Improved the release process\nfor 12 teams.\n- Mentored an intern\n\nDeveloper | Example Systems | 2022 – 2024\n- Built services\nTechnical Skills\nLanguages: Java, Python\nProjects\n• Network Monitor Jan 2024 – Mar 2024\n- Tech used: C++, SQL\nEducation\nB.Tech | Example University | 2018 – 2022",
  );
  assert.deepEqual(
    cv.left.map((e) => e.kind),
    [
      "heading",
      "item",
      "org",
      "meta",
      "bullet",
      "bullet",
      "divider",
      "item",
      "org",
      "meta",
      "bullet",
      "heading",
      "skill",
    ],
  );
  assert.equal(cv.left[4].text, "Improved the release process for 12 teams.");
  assert.equal(styled(cv.left.at(-1))[0].accent, true);
  assert.deepEqual(
    cv.right.map((e) => e.kind),
    ["heading", "item", "org", "meta", "heading", "project", "meta", "bullet"],
  );
  assert.equal(cv.right[6].text, "Jan 2024 – Mar 2024");
  assert.equal(styled(cv.right.at(-1)).at(-1).bold, true);
});
test("reviewed URLs override imported links and reject misleading hosts", () => {
  const t =
    "Example Name +91-9000000000\none@example.org | two@example.org\ngithub.com/candidate\nhttps://github.com/candidate/project\nEDUCATION\nUniversity\nEXPERIENCE\nDeveloper";
  assert.deepEqual(detected(t), ["https://github.com/candidate"]);
  const form = new FormData();
  form.set("profile-GitHub", "github.com.evil.example/account");
  assert.throws(() => readProfiles(form));
  form.set("profile-GitHub", "github.com/reviewed");
  form.set("profile-Other", "codeforces.com/profile/example");
  const cv = structure(t, readProfiles(form));
  assert.equal(cv.name, "Example Name");
  assert.equal(cv.contacts.filter((c) => c.icon === "mail").length, 2);
  assert.deepEqual(
    cv.contacts.filter((c) => c.href?.startsWith("https:")).map((c) => c.href),
    ["https://github.com/reviewed", "https://codeforces.com/profile/example"],
  );
  assert.equal(cv.left[0].text, "EXPERIENCE");
  assert.equal(cv.right[0].text, "EDUCATION");
});
test("tailoring replaces the generated target section on repeat edits", () => {
  const original =
    "Name\nname@example.invalid\n\nTarget role\nDeveloper\n\nSkills\nJava";
  const updated = tailor(tailor(original, sampleJD), sampleJD);
  assert.equal(updated.match(/Target role/g).length, 1);
  assert.ok(updated.startsWith("Name\nname@example.invalid\n\nTarget role"));
});
import {
  analyse,
  sampleJD,
  sampleResume,
  tailor,
  excerpts,
} from "../app/engine.ts";
test("tailoring keeps each achievement under its original role", () => {
  const output = tailor(
    "Candidate\n\nRole A\n- Managed team\n- Built tools\nRole B\n- Built APIs\n- Used Spring Boot",
    sampleJD,
    ["Used Spring Boot"],
  );
  assert.ok(
    output.includes(
      "Role A\n- Managed team\n- Built tools\nRole B\n- Used Spring Boot\n- Built APIs",
    ),
  );
});
test("review excerpts exclude contact lines and bound model input", () => {
  const { evidence, requirements } = excerpts(sampleResume, sampleJD);
  assert.ok(
    evidence.length > 0 && evidence.length <= 6 && requirements.length === 3,
  );
  assert.ok(!evidence.join("").includes("@"));
});
test("no credit for JavaScript when Java is required", () =>
  assert.equal(
    analyse("JavaScript", sampleJD).skills.find((x) => x.name === "Java").cv,
    0,
  ));
test("matches aliases and ignores repetition", () => {
  const a = analyse(sampleResume, sampleJD);
  assert.ok(a.skills.some((x) => x.name === "REST APIs" && x.cv && x.jd));
  assert.equal(a.score, analyse(sampleResume + " Java Java", sampleJD).score);
  assert.ok(a.gaps.includes("AWS"));
  assert.ok(!tailor(sampleResume, sampleJD).includes("AWS"));
});
test("all stages flag shortfalls", () => {
  for (let i = 0; i < 4; i++)
    assert.match(analyse("Java 1 year", sampleJD, i).tips[0], /3 years/);
});
test("sparse job descriptions do not get a score", () =>
  assert.equal(analyse(sampleResume, "Java developer").score, null));
