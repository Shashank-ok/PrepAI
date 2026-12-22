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
  kind:
    | "heading"
    | "item"
    | "bullet"
    | "body"
    | "org"
    | "project"
    | "meta"
    | "skill"
    | "divider";
};
const dates =
  /^(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z.]*[,\s-]+|\d{1,2}[./-])?(?:19|20)\d{2}(?!\d)/i;
const marker = /^(?:[-*–]\s+|[•▪●‣◦]\s*)/;
const action =
  /^(?:built|developed|implemented|created|designed|led|managed|worked|improved|deployed|optimized|maintained|delivered|reduced|increased|collaborated|wrote|supported|integrated|automated|shipped|engineered|launched|achieved|contributed|tech(?: stack| used)?\s*:|tools used:)\b/i;
const role =
  /\b(?:developer|engineer|analyst|designer|scientist|manager|intern|consultant|architect|lead|trainee|specialist|associate|researcher)\b/i;
const degree =
  /^(?:b\.?\s?(?:tech|e\b|sc|ca|com)|m\.?\s?(?:tech|e\b|sc|ca|ba)|bachelor|master|ph\.?d|class (?:x|1)|higher secondary|secondary school|diploma)/i;

// Keep entry boundaries in the editor, even when an imported CV has no blank lines.
function sectionEntries(section: string, lines: string[]): Entry[] {
  const list: Entry[] = [];
  const add = (kind: Entry["kind"], text: string) => {
    if (text) list.push({ kind, text });
  };
  const job = /experience|employment|history|internship/i.test(section);
  const school = /education/i.test(section);
  const projects = /projects/i.test(section);
  let boundary = true;
  for (const raw of lines) {
    if (!raw) {
      boundary = true;
      continue;
    }
    const text = raw.replace(marker, "").trim();
    const marked = marker.test(raw);
    const last = list.at(-1)?.kind;
    if (/skill|languages/i.test(section)) add("skill", text);
    else if (!job && !school && !projects)
      add(
        marked ||
          /awards|achievements|certification|profile links|leadership/i.test(
            section,
          )
          ? "bullet"
          : "body",
        text,
      );
    else if (dates.test(text) && !marked) add("meta", text);
    else {
      const description =
        action.test(text) ||
        /^(?:tech used|tech stack|tools? (?:& |and )?technologies|technologies|stack|tools used|description|cgpa|grade)\s*:/i.test(
          text,
        );
      const short = text.length <= 90 && !/[.!?]$/.test(text);
      const datedTitle = text.match(
        /^(.+?)\s+((?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z.]*\s+)?(?:19|20)\d\d(?:\s*[-–—]\s*(?:(?:[a-z]+\s+)?\d{4}|present|current))?)$/i,
      );
      const title =
        !description &&
        ((school && degree.test(text)) ||
          (marked && datedTitle && short) ||
          (projects && marked && boundary && short) ||
          (job &&
            !marked &&
            role.test(text.split(/[|•]/)[0]) &&
            (short || boundary)) ||
          (!marked &&
            (boundary ||
              (projects &&
                short &&
                last === "bullet" &&
                !/^https?:/i.test(text)))));
      if (title) {
        if (last && job) add("divider", " ");
        const parts =
          datedTitle && !/[|•]/.test(text) && !dates.test(text)
            ? [datedTitle[1].replace(/\s+[-–—]$/, ""), datedTitle[2]]
            : text.split(/\s*[|•]\s*/).filter(Boolean);
        const trailingDate = parts
          .at(-1)
          ?.match(/^(.+?)\s+[–—-]\s+((?:[A-Za-z]+\s+)?(?:19|20)\d\d\b.*)$/);
        if (trailingDate && !dates.test(parts.at(-1)!))
          parts.splice(-1, 1, trailingDate[1], trailingDate[2]);
        if (job && parts.length)
          parts.splice(0, 1, ...parts[0].split(/\s+at\s+|\s+@\s+/i));
        add(
          projects
            ? "project"
            : school &&
                !degree.test(text) &&
                /\b(?:university|school|college|institute|academy)\b/i.test(
                  text,
                )
              ? "org"
              : "item",
          parts.shift() || text,
        );
        if (!projects && parts[0] && !dates.test(parts[0]))
          add("org", parts.shift()!);
        if (parts.length)
          add(dates.test(parts[0]) ? "meta" : "body", parts.join(" | "));
      } else if (
        last === "item" &&
        !marked &&
        !description &&
        (short || /\b(?:Ltd|Inc|Corp|Co)\.$/i.test(text))
      )
        add("org", text);
      else if (/^(?:https?:\/\/|live (?:link|demo)|github\s*:)/i.test(text))
        add("body", text);
      else add("bullet", text);
    }
    boundary = false;
  }
  return list;
}
const headings =
  /^(?:(?:professional|career|personal|executive) (?:summary|profile|objective)|summary|objective|profile|education(?:al qualifications)?|(?:work |professional |relevant |industry )?experience|employment(?: history)?|work history|(?:technical |core |key |relevant |soft )?skills(?: and interests)?|(?:personal |selected |academic )?projects|achievements|awards|certifications?|internships?|languages|publications|volunteering|leadership|interests|training|additional information|coursework(?: subjects)?|positions of responsibility|profile links)$/i;
export function structure(text: string, links?: string[]) {
  const lines = text.split(/\r?\n/).map((x) => x.trim());
  while (lines.length && !lines[0]) lines.shift();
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
  let pending: string[] = [];
  function flush() {
    const items = sectionEntries(section, pending);
    if (items.length)
      target.push({ kind: "heading", text: section.toUpperCase() }, ...items);
    pending = [];
  }
  for (const raw of lines) {
    if (!raw) {
      if (section) pending.push("");
      continue;
    }
    let line = raw
      .replace(urlPattern, (m) =>
        available.includes(webLink(clean(m))) ? "" : m,
      )
      .trim();
    const key = line.replace(/:$/, "");
    if (headings.test(key)) {
      flush();
      section = key;
      target = /education|projects|coursework|certificat|languages/i.test(key)
        ? right
        : left;
      continue;
    }
    if (/^target role:?$/i.test(line)) {
      flush();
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
    // A PDF export can wrap a single bullet over several lines of text.
    const prev = pending.at(-1);
    if (
      prev &&
      marker.test(prev) &&
      !/[.!?]$/.test(prev) &&
      !marker.test(line) &&
      (/^[a-z]/.test(line) ||
        /[,–-]$/.test(prev) ||
        /\.\s+(?:github|https?:)/i.test(line)) &&
      !action.test(line) &&
      !dates.test(line) &&
      !/^https?:/.test(line) &&
      !/^[^:]+:(?!\/\/)/.test(line)
    ) {
      pending[pending.length - 1] += " " + line;
      continue;
    }
    pending.push(line);
  }
  flush();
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
  // Place education above projects regardless of the source section order.
  const edu = right.findIndex(
    (e) => e.kind === "heading" && /^EDUCATION/.test(e.text),
  );
  if (edu > 0) {
    const stop = right.findIndex((e, i) => i > edu && e.kind === "heading");
    right.unshift(...right.splice(edu, (stop < 0 ? right.length : stop) - edu));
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
export const blue = "103BC5";
export function styled(entry: Entry) {
  const { kind, text } = entry;
  const prefix =
    kind === "skill" ? text.match(/^[^:]{1,36}:(?!\/\/)\s*/)?.[0] : undefined;
  const tech =
    /^(?:tech used|tech stack|tools? (?:& |and )?technologies|technologies|stack|tools used):\s*/i.exec(
      text,
    )?.[0];
  const strong =
    /(\b\d[\d,.]*(?:%|\+)|\b(?:JavaScript|TypeScript|Java|Python|PostgreSQL|MySQL|MongoDB|React(?:\.js)?|Next\.js|Node\.js|Spring Boot|C\+\+|C#|SQL|Docker|Kubernetes|AWS|Azure|Redis|REST(?:ful)? APIs?|GraphQL|HTML|CSS|Git|Tailwind|FastAPI|Django|Flask|CI\/CD|Kafka|Go|Rust)(?![\w.]))/gi;
  const pieces: {
    text: string;
    href?: string;
    bold: boolean;
    accent: boolean;
  }[] = [];
  if (prefix || tech)
    pieces.push({ text: (prefix || tech)!, bold: !!prefix, accent: !!prefix });
  for (const f of fragments(text.slice((prefix || tech || "").length))) {
    const parts =
      !f.href && kind === "bullet" && !tech ? f.text.split(strong) : [f.text];
    parts.forEach((part, i) => {
      if (part)
        pieces.push({
          text: part,
          href: f.href,
          bold:
            !!f.href ||
            !!tech ||
            i % 2 === 1 ||
            ["org", "project", "heading"].includes(kind),
          accent: !!f.href || kind === "org" || kind === "project",
        });
    });
  }
  return pieces;
}

export function leftWidth(cv: ReturnType<typeof structure>) {
  const weight = (entries: Entry[]) =>
    entries.reduce(
      (sum, x) =>
        sum + (x.kind === "heading" ? 2 : Math.ceil(x.text.length / 48)),
      0,
    );
  const ratio = weight(cv.left) / (weight(cv.left) + weight(cv.right) || 1);
  return ratio < 0.22
    ? 173
    : ratio > 0.78
      ? 328
      : Math.max(214, Math.min(288, Math.round(275 + (ratio - 0.55) * 220)));
}
