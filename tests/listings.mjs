import test from "node:test";
import { terms, overlap } from "../app/listings.ts";
test("sparse excerpts use relevant terms without inventing a score", () => {
  const cv = terms("Snowflake developer with Python experience");
  assert.ok(
    overlap(cv, "Snowflake developer", "").weight >
      overlap(cv, "Unrelated", "Experience with Python").weight,
  );
  assert.deepEqual(
    overlap(cv, "Other work", "Experience with hiring").words,
    [],
  );
});
import assert from "node:assert/strict";
import { sourceOf, alertListings, indexedResults } from "../app/listings.ts";
const examples = {
  LinkedIn: "in.linkedin.com/jobs/view/12",
  Naukri: "www.naukri.com/job-listings-developer-123",
  Indeed: "in.indeed.com/viewjob?jk=abc",
  Wellfound: "wellfound.com/jobs/123-engineer",
  Instahyre: "www.instahyre.com/job-123/",
  Internshala: "internshala.com/job/detail/developer",
  Cutshort: "cutshort.io/job/dev-123",
};
test("match all seven board links without trusting provider labels", () => {
  for (const [source, url] of Object.entries(examples)) {
    const row = {
      link: "https://" + url,
      title: "Developer",
      snippet: "Java, Spring Boot and SQL experience in India.",
    };
    assert.equal(indexedResults(source, [row])[0].source, source);
    assert.equal(
      indexedResults(source, [
        { ...row, link: "https://other.example/jobs/view/12" },
      ]).length,
      0,
    );
  }
});
test("skip misleading hosts and insecure links", () => {
  for (const url of [
    "https://naukri.com.example",
    "http://cutshort.io/job/abc",
    "https://evil@linkedin.com",
    "javascript:alert(1)",
  ])
    assert.equal(sourceOf(url), "");
});
test("read multiple private alerts", () => {
  const items = alertListings(
    Object.values(examples)
      .map(
        (url) =>
          "Developer\nDemo\nPune\nJava, Docker, Kubernetes\nhttps://" + url,
      )
      .join("\n---\n"),
  );
  assert.deepEqual(
    items.map((x) => x.source),
    Object.keys(examples),
  );
});
