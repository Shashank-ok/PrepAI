import { z } from "zod";
import { createHash } from "node:crypto";

const attempts = new Map<string, { expires: number; count: number }>();
function allowed(ip: string) {
  const now = Date.now();
  for (const [k, v] of attempts) if (v.expires <= now) attempts.delete(k);
  const id = createHash("sha256").update(ip).digest("hex");
  const entry = attempts.get(id) ?? { expires: now + 600000, count: 0 };
  if (attempts.size >= 2000 || entry.count >= 6) return false;
  attempts.set(id, { ...entry, count: entry.count + 1 });
  return true;
}
const input = z.object({
  email: z.string().regex(/^[a-f0-9]{48}@login\.prepai\.invalid$/),
  password: z
    .string()
    .min(8)
    .refine((p) => Buffer.byteLength(p) <= 72),
});
export async function POST(request: Request) {
  const fail = (error: string, status = 400) =>
    Response.json({ error }, { status });
  const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.PREPAI_REGISTRATION_KEY;
  if (!key || !endpoint)
    return fail("Registration is temporarily unavailable.", 503);
  if (
    request.headers.get("sec-fetch-site") === "cross-site" ||
    (process.env.RENDER_EXTERNAL_URL &&
      request.headers.get("origin") !==
        new URL(process.env.RENDER_EXTERNAL_URL).origin)
  )
    return fail("Invalid origin.", 403);
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    !(
      Number(request.headers.get("content-length")) > 0 &&
      Number(request.headers.get("content-length")) <= 2048
    )
  )
    return fail("Invalid registration request.");
  const ip =
    request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
    "local";
  if (!allowed(ip))
    return fail("Too many attempts. Please try again in ten minutes.", 429);
  try {
    const payload = input.safeParse(await request.json());
    if (!payload.success)
      return fail(
        "Use at least 8 characters and at most 72 bytes for your password.",
      );
    const result = await fetch(endpoint + "/functions/v1/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-registration-key": key,
      },
      body: JSON.stringify(payload.data),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    if (result.status === 409)
      return fail(
        "Unable to create this account. Try signing in instead.",
        409,
      );
    if (result.status === 422)
      return fail("Registration was declined. Check your details.");
    if (result.status === 201) return Response.json({ created: true });
  } catch {}
  return fail(
    "Registration is temporarily unavailable. Please try again.",
    503,
  );
}
