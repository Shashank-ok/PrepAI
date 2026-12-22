export const profiles = {
  "github.com": "GitHub",
  "linkedin.com": "LinkedIn",
  "leetcode.com": "LeetCode",
  "codeforces.com": "Codeforces",
  "codechef.com": "CodeChef",
  "hackerrank.com": "HackerRank",
  "geeksforgeeks.org": "GeeksforGeeks",
  "codingninjas.com": "Coding Ninjas",
  "naukri.com": "Naukri",
  "gitlab.com": "GitLab",
  "kaggle.com": "Kaggle",
  "hackerearth.com": "HackerEarth",
  "atcoder.jp": "AtCoder",
};
export function webLink(input: string) {
  if (!input || input.length > 1024 || /[\s\\]/.test(input)) return "";
  try {
    const url = new URL(
      input.match(/^https?:\/\//i) ? input : "https://" + input,
    );
    if (
      !/^https?:$/.test(url.protocol) ||
      !url.hostname.includes(".") ||
      url.username ||
      url.password ||
      url.port ||
      url.hostname === "http" ||
      url.hostname === "https"
    )
      return "";
    url.protocol = "https:";
    return url.href;
  } catch {
    return "";
  }
}
export function label(url: string) {
  const host = new URL(url).hostname;
  const known = Object.keys(profiles).find(
    (d) => host === d || host.endsWith("." + d),
  );
  return known ? profiles[known] : host.replace(/^www\./, "");
}
const urlPattern =
  /(?:https?:\/\/|www\.|(?:github|linkedin|leetcode|codeforces|codechef|hackerrank|codingninjas|gitlab|kaggle|hackerearth)\.com\/|(?:geeksforgeeks\.org|atcoder\.jp)\/)[^\s<>()|•]+/gi;
const clean = (s: string) => s.replace(/[.,;:]+$/, "");
export function detected(text: string) {
  return [
    ...new Set(
      (text.match(urlPattern) || [])
        .map((x) => webLink(clean(x)))
        .filter((url) => {
          if (!url) return false;
          const u = new URL(url);
          if (!Object.values(profiles).includes(label(url))) return false;
          return (
            u.pathname !== "/" &&
            (label(url) !== "GitHub" ||
              u.pathname.split("/").filter(Boolean).length === 1)
          );
        }),
    ),
  ].slice(0, 12);
}
export function readProfiles(form: FormData) {
  const result: string[] = [];
  for (const name of ["GitHub", "LinkedIn", "LeetCode", "Other"]) {
    for (const val of String(form.get("profile-" + name) || "")
      .split(/\s+/)
      .filter(Boolean)) {
      const url = webLink(val);
      if (
        !url ||
        (name !== "Other" &&
          (label(url) !== name || new URL(url).pathname === "/"))
      )
        throw Error(
          "Enter a full " + name + " profile URL or leave the field blank.",
        );
      result.push(url);
    }
    form.delete("profile-" + name);
  }
  if (result.length > 12) throw Error("Include up to 12 profile links.");
  return [...new Set(result)];
}
export type Contact = { text: string; href?: string; icon: string };
export type Entry = {
  text: string;
  kind: "heading" | "item" | "bullet" | "body";
};
const headings =
  /^(?:(?:professional|career|personal|executive) (?:summary|profile|objective)|summary|objective|profile|education(?:al qualifications)?|(?:work |professional |relevant |industry )?experience|employment(?: history)?|work history|(?:technical |core |key |relevant |soft )?skills(?: and interests)?|(?:personal |selected |academic )?projects|achievements|awards|certifications?|internships?|languages|publications|volunteering|leadership|interests|training|additional information|coursework(?: subjects)?|positions of responsibility|profile links)$/i;
export function structure(text: string, links?: string[]) {
  const lines = text
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
  const contacts: Contact[] = [];
  const mail = /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g;
  const phone = /(?:\+?\d[ ()-]*){9,14}\d/g;
  const available = detected(text);
  const chosen = (links ?? available).map(webLink).filter(Boolean);
  function contact(raw: string) {
    return raw
      .replace(mail, (m) => {
        contacts.push({ text: m, href: "mailto:" + m, icon: "mail" });
        return "";
      })
      .replace(phone, (p) => {
        contacts.push({
          text: p,
          href: "tel:" + p.replace(/[^\d+]/g, ""),
          icon: "phone",
        });
        return "";
      })
      .replace(
        /\b(?:GitHub|LinkedIn|LeetCode)(?: Profile)?\b(?!\.|\s+Actions)/gi,
        "",
      )
      .replace(/[•|§\uFFFD\ue000-\uf8ff]|(?:^|\s)#(?=\s|$)/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  const name = contact(
    (lines.shift() || "").replace(urlPattern, (m) =>
      available.includes(webLink(clean(m))) ? "" : m,
    ),
  );
  let title = "";
  let section = "",
    target: Entry[] = [];
  const intro: Entry[] = [],
    left: Entry[] = [],
    right: Entry[] = [];
  for (const raw of lines) {
    let line = raw
      .replace(urlPattern, (m) =>
        available.includes(webLink(clean(m))) ? "" : m,
      )
      .trim();
    const key = line.replace(/:$/, "");
    if (headings.test(key)) {
      section = key;
      target = /education|projects|coursework|certificat|languages/i.test(key)
        ? right
        : left;
      if (!/^profile links$/i.test(key))
        target.push({ kind: "heading", text: key.toUpperCase() });
      continue;
    }
    if (/^target role:?$/i.test(line)) {
      section = "target";
      continue;
    }
    if (section === "target" || /^target role:/i.test(line)) {
      title = line.replace(/^target role:\s*/i, "");
      section = "";
      continue;
    }
    if (!section) {
      const details = contact(line).replace(
        /^(?:e-?mail|phone|mobile|tel)\s*:?\s*$/i,
        "",
      );
      if (!details) continue;
      if (
        !title &&
        details.length < 75 &&
        /\b(engineer|developer|analyst|designer|scientist|manager|intern|student)\b/i.test(
          details,
        )
      ) {
        title = details;
        continue;
      }
      if (
        details.length < 65 &&
        (!details.includes(":") || /^location:/i.test(details)) &&
        !/^(roll|bachelor|master|b\.?tech|university|institute|indian institute)/i.test(
          details,
        ) &&
        !details.includes("@") &&
        !details.includes("://")
      ) {
        contacts.push({
          text: details.replace(/^location:\s*/i, ""),
          icon: "location",
        });
        continue;
      }
      intro.push({ text: details, kind: "body" });
      continue;
    }
    if (!line || /^(?:GitHub|LinkedIn|LeetCode)(?: Profile)?\s*:?$/i.test(line))
      continue;
    const bullet = /^[-*•▪–]\s*/.test(line);
    target.push({
      kind: bullet
        ? "bullet"
        : !/summary|skill|coursework|achievements|languages/i.test(section) &&
            (target.at(-1)?.kind === "heading" ||
              target.at(-1)?.kind === "bullet")
          ? "item"
          : "body",
      text: line.replace(/^[-*•▪–]\s*/, ""),
    });
  }
  for (const href of new Set(chosen))
    contacts.push({ text: label(href), href, icon: label(href) });
  if (!left.length && right.length) {
    const split = right.findIndex((x, i) => i > 0 && x.kind === "heading");
    if (split > 0) left.push(...right.splice(split));
  }
  if (!right.length && left.length) {
    const split = left.findIndex(
      (x, i) => i > left.length * 0.4 && x.kind === "heading",
    );
    if (split > 0) right.push(...left.splice(split));
  }
  return { name, title, contacts, intro, left, right };
}
export function fragments(value: string) {
  const result: { text: string; href?: string }[] = [];
  let index = 0;
  for (const match of value.matchAll(urlPattern)) {
    const link = webLink(clean(match[0]));
    if (!link) continue;
    result.push(
      { text: value.slice(index, match.index) },
      { text: label(link) === "GitHub" ? "GitHub" : label(link), href: link },
    );
    index = match.index + match[0].length;
  }
  result.push({ text: value.slice(index) });
  return result;
}
