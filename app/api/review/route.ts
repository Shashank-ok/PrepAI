import { z } from "zod";
const lines = z.array(z.string().trim().min(1).max(360)).min(1).max(6);
const requestSchema = z.object({ requirements: lines.max(3), evidence: lines });
const quota = new Map<string, number>();
let reset = 0;
export async function POST(req: Request) {
  const fail = (status: number) =>
    Response.json(
      {
        error:
          status === 429
            ? "Review limit reached. Please try again in ten minutes."
            : "AI review unavailable. You can still use the skills report.",
      },
      { status },
    );
  const key = process.env.PREPAI_REVIEW_KEY;
  const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!key || !endpoint) return fail(503);
  if (
    req.headers.get("sec-fetch-site") === "cross-site" ||
    (process.env.RENDER_EXTERNAL_URL &&
      req.headers.get("origin") !==
        new URL(process.env.RENDER_EXTERNAL_URL).origin)
  )
    return fail(403);
  const size = Number(req.headers.get("content-length"));
  if (
    !(size > 0 && size <= 16000) ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return fail(400);
  const input = requestSchema.safeParse(await req.json().catch(() => null));
  if (!input.success) return fail(400);
  const now = Date.now();
  if (now >= reset) {
    quota.clear();
    reset = now + 600000;
  }
  const ip =
    req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
  const used = quota.get(ip) || 0;
  if (used >= 10 || quota.size >= 1000) return fail(429);
  quota.set(ip, used + 1);
  try {
    const r = await fetch(endpoint + "/functions/v1/evidence", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-review-key": key },
      body: JSON.stringify(input.data),
      cache: "no-store",
      signal: AbortSignal.timeout(40000),
    });
    if (!r.ok) return fail(503);
    const { scores } = await r.json();
    const matrix = z
      .array(z.array(z.number()).length(input.data.evidence.length))
      .length(input.data.requirements.length)
      .parse(scores);
    return Response.json(
      { scores: matrix },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return fail(503);
  }
}
