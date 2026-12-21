export async function GET() {
  const sources = [
    "https://boards-api.greenhouse.io/v1/boards/commerceiq/jobs?content=true",
    "https://api.lever.co/v0/postings/hevodata?mode=json",
  ];
  const results = await Promise.allSettled(
    sources.map(async (url, i) => {
      const response = await fetch(url, {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(7000),
      });
      if (!response.ok) throw Error();
      const body = await response.json();
      return (i ? body : body.jobs)
        .map((x: any) => ({
          description: String(i ? x.descriptionPlain : x.content || "")
            .replaceAll("&lt;", "<")
            .replaceAll("&gt;", ">")
            .replace(/<[^>]+>/g, " ")
            .replaceAll("&amp;", "&")
            .replaceAll("&nbsp;", " ")
            .replace(/\s+/g, " ")
            .slice(0, 28000),
          title: i ? x.text : x.title,
          company: i ? "Hevo" : "CommerceIQ",
          city: i ? x.categories?.location : x.location?.name,
          url: i ? x.hostedUrl : x.absolute_url,
        }))
        .filter(
          (x: any) =>
            /india|bangalore|bengaluru|delhi|mumbai|hyderabad|chennai|pune|gurugram|noida/i.test(
              x.city,
            ) && /^https:\/\//.test(x.url),
        );
    }),
  );
  return Response.json(
    results.flatMap((x) => (x.status === "fulfilled" ? x.value : [])),
    { status: results.every((x) => x.status === "rejected") ? 503 : 200 },
  );
}
