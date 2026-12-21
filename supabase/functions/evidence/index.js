// Only the PrepAI server may invoke inference. Do not log submitted text.
const expected = "REPLACE_WITH_AI_KEY_SHA256";
const model = new Supabase.ai.Session("gte-small");
Deno.serve(async (req) => {
  const key = req.headers.get("x-review-key");
  if (req.method !== "POST" || key?.length !== 64)
    return new Response(null, { status: 401 });
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(key),
  );
  if (
    Array.from(new Uint8Array(digest), (x) =>
      x.toString(16).padStart(2, "0"),
    ).join("") !== expected
  )
    return new Response(null, { status: 403 });
  try {
    const { requirements, evidence } = await req.json();
    if (
      ![requirements, evidence].every(
        (a) =>
          Array.isArray(a) &&
          a.length >= 1 &&
          a.length <= 6 &&
          a.every((x) => typeof x === "string" && x.length <= 360),
      )
    )
      return new Response(null, { status: 400 });
    const vectors = [];
    for (const line of [...requirements, ...evidence]) {
      const embedding = await model.run(line, {
        mean_pool: true,
        normalize: true,
      });
      if (embedding?.length !== 384) throw Error();
      vectors.push(Array.from(embedding));
    }
    const docs = vectors.splice(requirements.length);
    const scores = vectors.map((v) =>
      docs.map((d) => v.reduce((sum, n, i) => sum + n * d[i], 0)),
    );
    return Response.json(
      { scores },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return new Response(null, { status: 503 });
  }
});
