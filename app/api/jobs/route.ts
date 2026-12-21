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
  const jobs = await pending;
  if (!jobs.length) expires = Date.now() + 30000;
  return Response.json(jobs, { status: jobs.length ? 200 : 503 });
}
