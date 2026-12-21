// This endpoint only provisions internal, non-deliverable login IDs.
// The server verifies its own credential before invoking the Supabase admin API.
const expected = "REPLACE_WITH_SERVER_KEY_SHA256";
const reply = (status) => new Response(null, { status });
Deno.serve(async (request) => {
  if (request.method !== "POST") return reply(405);
  const credential = request.headers.get("x-registration-key");
  if (!credential || credential.length !== 64) return reply(401);
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(credential),
  );
  const fingerprint = Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  if (fingerprint !== expected) return reply(403);
  try {
    const { email, password } = await request.json();
    if (
      typeof email !== "string" ||
      !/^[a-f0-9]{48}@login\.prepai\.invalid$/.test(email) ||
      typeof password !== "string" ||
      password.length < 8 ||
      new TextEncoder().encode(password).length > 72
    )
      return reply(400);
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!key) return reply(503);
    const created = await fetch(
      Deno.env.get("SUPABASE_URL") + "/auth/v1/admin/users",
      {
        method: "POST",
        headers: {
          apikey: key,
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
          email_confirm: true,
          app_metadata: { prepai_login: true },
        }),
      },
    );
    if (created.ok) return reply(201);
    const failure = await created.json();
    if (
      failure.code === "email_exists" ||
      failure.code === "user_already_exists"
    )
      return reply(409);
    return reply(created.status === 422 ? 422 : 503);
  } catch {
    return reply(503);
  }
});
