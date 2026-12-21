import { test } from "node:test";
import assert from "node:assert/strict";
import { analyse, sampleJD, sampleResume, tailor } from "../app/engine.ts";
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
