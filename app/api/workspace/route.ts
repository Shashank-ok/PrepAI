import { cookies } from "next/headers";
import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { mkdirSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { empty, type Data } from "../../engine";
const uid = () => randomBytes(32).toString("hex");
const digest = (v: string) => createHash("sha256").update(v).digest("hex");
const passwordHash = async (v: string, salt: string) =>
  ((await promisify(scrypt)(v, salt, 64)) as Buffer).toString("hex");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const cloud = !!(url && key);
let db: import("node:sqlite").DatabaseSync | undefined;
function local() {
  if (!db) {
    mkdirSync(".data", { recursive: true });
    const { DatabaseSync } = process.getBuiltinModule(
      "node:sqlite",
    ) as typeof import("node:sqlite");
    db = new DatabaseSync(".data/workspace.db");
    db.exec(
      "CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, value TEXT, expiry INTEGER)",
    );
    const cleanup = () =>
      db?.prepare("delete from records where expiry <= ?").run(Date.now());
    cleanup();
    setInterval(cleanup, 60000).unref();
  }
  return db;
}
async function read(id: string) {
  const row = local()
    .prepare(
      "SELECT value FROM records WHERE id=? AND (expiry is null OR expiry>?)",
    )
    .get(id, Date.now());
  return row ? JSON.parse(String(row.value)) : null;
}
async function write(id: string, value: unknown, expiry: number | null = null) {
  if (value === null) local().prepare("delete from records where id=?").run(id);
  else
    local()
      .prepare("INSERT OR REPLACE INTO records VALUES(?,?,?)")
      .run(id, JSON.stringify(value), expiry);
}
const scan = z.object({
  id: z.string(),
  resume: z.string().min(1).max(60000),
  jd: z.string().min(1).max(30000),
  date: z.string(),
  name: z.string(),
  level: z.number().int().min(0).max(3),
  title: z.string(),
  ai: z.string().optional(),
});
const workspace = z.object({
  scans: z.array(scan),
  versions: z.array(
    z.object({
      id: z.string(),
      root: z.string(),
      name: z.string(),
      date: z.string(),
      text: z.string(),
      classic: z.boolean(),
    }),
  ),
  jobs: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      company: z.string(),
      stage: z.string(),
      salary: z.string(),
      notes: z.string(),
      url: z.string().regex(/^(https?:\/\/|$)/i),
      jd: z.string(),
      archived: z.boolean(),
      version: z.string(),
      date: z.string(),
      due: z.string(),
      score: z.number().optional(),
    }),
  ),
});
export async function POST(req: Request) {
  const fail = (error: string, status = 400) =>
    Response.json({ error }, { status });
  try {
    if (
      !req.headers.get("content-type")?.startsWith("application/json") ||
      req.headers.get("sec-fetch-site") === "cross-site"
    )
      return fail("Invalid request", 403);
    if ((process.env.RENDER || url || key) && !cloud)
      return fail("Connect Supabase before using this deployment.", 503);
    if (Number(req.headers.get("content-length")) > 4000000)
      return fail("Request too large", 413);
    const raw = await req.text();
    if (raw.length > 4000000)
      return fail("Storage limit reached. Remove older entries first.");
    const { action, email, password, token, data, account } = JSON.parse(raw);
    const jar = await cookies(),
      now = Date.now();
    let secret = jar.get("prepai")?.value || uid(),
      sid = "session:" + digest(secret);
    let session = await read(sid);
    if (!session) {
      secret = uid();
      sid = "session:" + digest(secret);
      session = { start: now };
    }
    if (action === "logout") {
      await write(sid, null);
      jar.delete("prepai");
      return Response.json({ data: empty() });
    }
    if (cloud && token) {
      const client = createClient(url!, key!, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: "Bearer " + token } },
      });
      const {
        data: { user },
        error: authError,
      } = await client.auth.getUser(token);
      if (authError || !user?.email)
        return fail("Sign in again to continue.", 401);
      if (action === "save" && account !== user.email)
        return fail("Account changed. Reload before continuing.", 401);
      const { data: stored, error } = await client
        .from("prepai_workspaces")
        .select("content")
        .eq("owner", user.id)
        .maybeSingle();
      if (error) throw error;
      const result = workspace.parse(
        action === "save" ? data : (stored?.content ?? empty()),
      );
      const guest = session.scan;
      if (
        guest &&
        (await read(sid)) &&
        !result.scans.some((s) => s.id === guest.id)
      )
        result.scans.unshift(guest);
      if (guest || action === "save") {
        const { error: saveError } = await client
          .from("prepai_workspaces")
          .upsert({ owner: user.id, content: result });
        if (saveError) throw saveError;
      }
      if (guest) {
        await write(sid, null);
        jar.delete("prepai");
      }
      return Response.json({ email: user.email, data: result });
    }
    if (["login", "register", "oauth"].includes(action)) {
      let user = "",
        address = String(email || "")
          .toLowerCase()
          .trim();
      if (cloud) return fail("Please sign in.", 401);
      else {
        if (
          !z.email().safeParse(address).success ||
          typeof password !== "string" ||
          password.length < 8 ||
          password.length > 256
        )
          return fail(
            "Enter a valid email and at least 8 password characters.",
          );
        user = digest(address);
        let ak = "auth:" + user,
          record = await read(ak);
        if (action === "register") {
          if (record) return fail("Account already exists. Sign in instead.");
          let salt = uid(),
            hash = await passwordHash(password, salt);
          try {
            local()
              .prepare("INSERT INTO records VALUES(?,?,NULL)")
              .run(ak, JSON.stringify({ salt, hash }));
          } catch {
            return fail("Account already exists.");
          }
        } else if (
          !record ||
          !timingSafeEqual(
            Buffer.from(record.hash),
            Buffer.from(await passwordHash(password, record.salt)),
          )
        )
          return fail("Incorrect email or password.");
      }
      const guest = session.scan;
      if (guest && !session.user && (await read(sid))) {
        const prior: Data = (await read("user:" + user)) || empty();
        if (!prior.scans.some((s) => s.id === guest.id))
          prior.scans.unshift(guest);
        await write("user:" + user, prior);
      }
      await write(sid, null);
      secret = uid();
      sid = "session:" + digest(secret);
      session = { start: now, user, email: address };
    }
    if (action === "save") {
      if (account !== (session.email || ""))
        return fail("The session changed. Reload before continuing.", 401);
      if (session.user)
        await write("user:" + session.user, workspace.parse(data));
      else {
        const next = scan.parse(data.scans[0]);
        if (
          session.scan &&
          (session.scan.id !== next.id ||
            session.scan.resume !== next.resume ||
            session.scan.jd !== next.jd)
        )
          return fail("Sign in for another scan.", 401);
        session.scan = next;
      }
    }
    let expiry = session.user
      ? now + 7 * 86400000
      : Math.min(now + 1800000, session.start + 7200000);
    if (session.scan || session.user) await write(sid, session, expiry);
    jar.set("prepai", secret, {
      httpOnly: true,
      sameSite: "lax",
      secure: !!process.env.RENDER,
      path: "/",
      expires: new Date(expiry),
    });
    const result = session.user
      ? (await read("user:" + session.user)) || empty()
      : { ...empty(), scans: session.scan ? [session.scan] : [] };
    return Response.json({ email: session.email || "", data: result, expiry });
  } catch (e) {
    return fail(
      e instanceof z.ZodError
        ? "Invalid data. Check the length and URL fields."
        : "Unable to save the workspace. Please retry.",
      500,
    );
  }
}
