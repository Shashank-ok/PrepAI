export async function GET() {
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
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(10000),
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
  return Response.json(
    results.flatMap((x) => (x.status === "fulfilled" ? x.value : [])),
    { status: results.every((x) => x.status === "rejected") ? 503 : 200 },
  );
}
