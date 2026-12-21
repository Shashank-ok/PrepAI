export const domains: Record<string, string> = {
  LinkedIn: "linkedin.com",
  Naukri: "naukri.com",
  Indeed: "indeed.com",
  Wellfound: "wellfound.com",
  Instahyre: "instahyre.com",
  Internshala: "internshala.com",
  Cutshort: "cutshort.io",
};
export const sources = [...Object.keys(domains), "Company careers"];
const ignore = new Set(
  "your with that from this their have will they about company role experience years year skills required working work team other must should india bengaluru bangalore across building including using seeking hiring looking".split(
    " ",
  ),
);
export function terms(value: string) {
  return new Set(
    (value.toLowerCase().match(/[a-z][a-z0-9+#]{3,}/g) || []).filter(
      (word) => !ignore.has(word),
    ),
  );
}
export function overlap(cv: Set<string>, title: string, description: string) {
  const headline = terms(title);
  const common = [...terms(title + " " + description)].filter((word) =>
    cv.has(word),
  );
  return {
    weight: common.reduce((sum, term) => sum + (headline.has(term) ? 3 : 1), 0),
    words: common.slice(0, 4),
  };
}
export type Listing = {
  title: string;
  company: string;
  city: string;
  description: string;
  url: string;
  source: string;
  summary?: boolean;
};
export function sourceOf(url: string) {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || u.username || u.password || u.port)
      return "";
    return (
      Object.keys(domains).find(
        (k) =>
          u.hostname === domains[k] || u.hostname.endsWith("." + domains[k]),
      ) || ""
    );
  } catch {
    return "";
  }
}
export function indexedResults(source: string, rows: any[]): Listing[] {
  const paths: Record<string, RegExp> = {
    LinkedIn: /\/jobs\/view\//,
    Naukri: /\/job-listings-/,
    Indeed: /\/(?:viewjob|rc\/clk|pagead\/clk)/,
    Wellfound: /\/jobs\/\d+/,
    Instahyre: /\/job[-/]/,
    Internshala: /\/(?:job|internship)\/detail\//,
    Cutshort: /\/job\//,
  };
  return rows.flatMap((row) => {
    const url = row?.link;
    if (
      !paths[source] ||
      sourceOf(url) !== source ||
      !paths[source].test(new URL(url).pathname) ||
      !row.title ||
      !row.snippet
    )
      return [];
    const title = String(row.title)
      .split(/\s+\|\s+/)[0]
      .slice(0, 160);
    const company =
      row.rich_snippet?.top?.extensions
        ?.find?.((s: string) => /^Company: /i.test(s))
        ?.slice(9) || "";
    return [
      {
        source,
        title,
        company,
        description: String(row.snippet).slice(0, 1200),
        url,
        city: String(
          row.rich_snippet?.top?.detected_extensions?.location || "India",
        ),
        summary: true,
      },
    ];
  });
}
export function alertListings(text: string): Listing[] {
  const rows: Listing[] = [];
  for (const block of text.split(/\r?\n\s*---+\s*\r?\n/)) {
    const lines = block
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean);
    const url = lines.find((x) => sourceOf(x));
    if (!url) continue;
    const [title, company, city, ...details] = lines.filter((x) => x !== url);
    if (!title || !company || !city || !details.length) continue;
    rows.push({
      title: title.slice(0, 160),
      company: company.slice(0, 120),
      city: city.slice(0, 120),
      description: details.join("\n").slice(0, 28000),
      url,
      source: sourceOf(url),
    });
  }
  return rows.slice(0, 100);
}
