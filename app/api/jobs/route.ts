// Share one refresh across searches, storing only filtered India listings.
let pending: Promise<any[]> | undefined;
let expires = 0;
async function refresh() {
  const sources = [
    "CommerceIQ",
    "Hevo",
    "Rubrik",
    "Twilio",
    "MongoDB",
    "Databricks",
    "Okta",
    "Zscaler",
  ];
  const results = await Promise.allSettled(
    sources.map(async (company) => {
      const i = company === "Hevo";
      const url = i
        ? "https://api.lever.co/v0/postings/hevodata?mode=json"
        : "https://boards-api.greenhouse.io/v1/boards/" +
          company.toLowerCase() +
          "/jobs?content=true";
      const response = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw Error();
      const body = await response.json();
      return (i ? body : body.jobs)
        .filter((x: any) =>
          /\bindia\b|bangalore|bengaluru|delhi|mumbai|hyderabad|chennai|pune|gurugram|gurgaon|noida|kolkata|ahmedabad|kochi/i.test(
            i ? x.categories?.location : x.location?.name,
          ),
        )
        .map((x: any) => ({
          description: String(
            i
              ? [
                  x.descriptionPlain,
                  ...(x.lists || []).map((l: any) => l.content),
                ].join(" ")
              : x.content || "",
          )
            .replaceAll("&lt;", "<")
            .replaceAll("&gt;", ">")
            .replace(/<[^>]+>/g, " ")
            .replaceAll("&amp;", "&")
            .replaceAll("&nbsp;", " ")
            .replace(/&#39;|&#x27;/g, "'")
            .replace(/&quot;/g, '"')
            .replace(/\s+/g, " ")
            .slice(0, 28000),
          title: i ? x.text : x.title,
          company,
          source: "Company careers",
          city: i ? x.categories?.location : x.location?.name,
          url: i ? x.hostedUrl : x.absolute_url,
        }))
        .filter((x: any) => /^https:\/\//.test(x.url));
    }),
  );
  expires =
    Date.now() +
    (results.some((x) => x.status === "rejected") ? 300000 : 1800000);
  return results.flatMap((x) => (x.status === "fulfilled" ? x.value : []));
}
export async function GET() {
  if (!pending || Date.now() >= expires) {
    expires = Date.now() + 30000;
    pending = refresh();
  }
  const [employers, external] = await Promise.all([pending, dailySearch()]);
  const jobs = [...employers, ...external];
  if (!jobs.length) expires = Date.now() + 30000;
  return Response.json(jobs, {
    status: jobs.length ? 200 : 503,
    headers: {
      "X-Board-Search": !process.env.SERPAPI_KEY
        ? "disabled"
        : external.length
          ? "available"
          : "empty",
    },
  });
}
import { indexedResults, sourceOf, type Listing } from "../../listings";
async function cacheBatch(
  payload?: Listing[],
): Promise<{ claimed: boolean; entries: Listing[] }> {
  const credential = process.env.PREPAI_JOB_CACHE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const apikey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!credential || !url || !apikey) throw Error("No job cache");
  const response = await fetch(url + "/rest/v1/rpc/prepai_job_batch", {
    method: "POST",
    headers: { apikey, "Content-Type": "application/json" },
    body: JSON.stringify({ credential, payload }),
    cache: "no-store",
    signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) throw Error("Cache unavailable");
  return response.json();
}
const queries: Record<string, string> = {
  LinkedIn: "linkedin.com/jobs/view/",
  Naukri: "naukri.com/job-listings-",
  Indeed: "in.indeed.com/viewjob",
  Wellfound: "wellfound.com/jobs/",
  Instahyre: "instahyre.com",
  Internshala: "internshala.com/job/detail/",
  Cutshort: "cutshort.io/job/",
};
let daily: { day: string; results: Promise<Listing[]> } | undefined;
function dailySearch() {
  const key = process.env.SERPAPI_KEY?.trim();
  if (!key) return Promise.resolve([]);
  const day = new Date().toISOString().slice(0, 10);
  if (daily?.day === day) return daily.results;
  // One shared batch per day. Never send user input, credentials or CV contents in the search terms.
  const term = [
    "software engineer",
    "data engineer",
    "developer",
    "DevOps",
    "analyst",
    "frontend",
    "backend",
  ][new Date().getUTCDay()];
  const results = (async () => {
    const batch = await cacheBatch();
    if (!batch.claimed) return batch.entries;
    const response = await fetch(
      "https://serpapi.com/account.json?" +
        new URLSearchParams({ api_key: key }),
      {
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      },
    ).catch(() => null);
    if (!response?.ok) return batch.entries;
    const account = await response.json();
    if (
      account.plan_monthly_price !== 0 ||
      !/free/i.test(account.plan_name || account.plan_id || "") ||
      !(account.plan_searches_left >= 8)
    )
      return batch.entries;
    const fresh = await Promise.allSettled(
      [...Object.keys(queries), "Google Jobs"].map(async (name) => {
        const jobs = name === "Google Jobs";
        const params = new URLSearchParams({
          api_key: key,
          engine: jobs ? "google_jobs" : "google",
          gl: "in",
          hl: "en",
          google_domain: "google.co.in",
          q: jobs
            ? term + " jobs in India"
            : "site:" + queries[name] + " " + term + " India",
          ...(!jobs ? { tbs: "qdr:m" } : {}),
        });
        const r = await fetch("https://serpapi.com/search.json?" + params, {
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(16000),
        });
        if (!r.ok) throw Error("Search unavailable");
        const body = await r.json();
        if (!jobs) return indexedResults(name, body.organic_results || []);
        const out: Listing[] = [];
        for (const job of body.jobs_results || []) {
          if (!job.title || !job.description) continue;
          for (const option of job.apply_options || []) {
            const source = sourceOf(option.link);
            if (source)
              out.push({
                source,
                url: option.link,
                title: String(job.title).slice(0, 160),
                city: String(job.location || "India"),
                company: String(job.company_name || ""),
                description: String(job.description).slice(0, 28000),
              });
          }
        }
        return out;
      }),
    ).then((all) =>
      all.flatMap((row) => (row.status === "fulfilled" ? row.value : [])),
    );
    await cacheBatch(fresh).catch(() => null);
    return [...fresh, ...batch.entries];
  })().catch(() => []);
  daily = { day, results };
  return results;
}
