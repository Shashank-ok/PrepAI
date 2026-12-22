"use client";
import { useEffect, useRef, useState } from "react";
import { alertListings, sources, overlap, terms } from "./listings";
import {
  LayoutDashboard,
  ScanLine,
  FilePenLine,
  FolderOpen,
  BriefcaseBusiness,
  Columns3,
  History,
  Settings,
  HelpCircle,
  Menu,
  Bell,
  ChevronRight,
  ArrowRight,
  FileText,
  UploadCloud,
  ClipboardList,
  ShieldCheck,
  Sparkles,
  PlayCircle,
  X,
  Check,
  CircleAlert,
  Search,
  Plus,
  Trash2,
  Download,
  MapPin,
  ExternalLink,
  LogOut,
  Archive,
  PanelLeft,
  ArrowUpRight,
  Bookmark,
  RotateCcw,
  UserRound,
  Clock3,
  LockKeyhole,
} from "lucide-react";
import {
  analyse,
  career,
  empty,
  levels,
  pattern,
  role,
  sampleJD,
  sampleResume,
  stages,
  tailor,
  semanticReview,
  type Data,
  type Job,
  type Scan,
  type Version,
} from "./engine";
import { parseFile, localReview } from "./files";
import { ResumePreview, ProfileFields } from "./ResumePreview";
import { readProfiles, detected } from "./resume";
import { createClient } from "@supabase/supabase-js";
const cloud =
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      )
    : null;
const nav = [
  "Dashboard",
  "Resume Analyser",
  "Resume Builder",
  "My Resumes",
  "Find Jobs",
  "Job Tracker",
  "Scan History",
];
const icons = [
  LayoutDashboard,
  ScanLine,
  FilePenLine,
  FolderOpen,
  BriefcaseBusiness,
  Columns3,
  History,
];
const id = () => crypto.randomUUID(),
  now = () => new Date().toISOString(),
  stamp = (d: string) =>
    new Date(d).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
const blank = (): Job => ({
  id: id(),
  title: "",
  company: "",
  salary: "",
  notes: "",
  stage: "Saved",
  url: "",
  jd: "",
  version: "",
  date: now(),
  due: "",
  archived: false,
});
const blankVersion = (): Version => ({
  id: "",
  root: "",
  name: "",
  text: "",
  classic: false,
  date: "",
});
async function loginId(address: string) {
  const input = new TextEncoder().encode(
    "prepai:v1:" + address.trim().toLowerCase(),
  );
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", input));
  return (
    Array.from(bytes.slice(0, 24), (b) => b.toString(16).padStart(2, "0")).join(
      "",
    ) + "@login.prepai.invalid"
  );
}
async function api(action: string, body: object = {}) {
  const token = cloud
    ? (await cloud.auth.getSession()).data.session?.access_token
    : undefined;
  const r = await fetch("/api/workspace", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, token, ...body }),
  });
  const value = await r.json();
  if (!r.ok) throw Error(value.error);
  return value;
}
export default function App() {
  const [page, P] = useState(1),
    [mobile, M] = useState(false),
    [small, S] = useState(false),
    [modal, O] = useState(""),
    [msg, N] = useState(""),
    [data, D] = useState<Data>(empty),
    [email, E] = useState(""),
    [busy, B] = useState(false),
    [ready, R] = useState(false);
  const [resume, A] = useState(""),
    [jd, J] = useState(""),
    [filename, F] = useState(""),
    [paste, T] = useState(false),
    [drag, G] = useState(false),
    [scan, Q] = useState<Scan | null>(null),
    [tab, U] = useState(0),
    [sample, H] = useState(false);
  const [draft, V] = useState<Version>(blankVersion),
    [job, K] = useState<Job | null>(null),
    [archive, W] = useState(false),
    [query, Y] = useState(""),
    [city, C] = useState(""),
    [compare, L] = useState(""),
    [fallback, Z] = useState(false),
    [results, SetResults] = useState<any[]>([]),
    [status, SetStatus] = useState("");
  const next = useRef<null | (() => void)>(null),
    file = useRef<HTMLInputElement>(null),
    expiry = useRef(0);
  const error = (e: any) => N(e.message || "Something went wrong. Try again.");
  function sync(r: any) {
    E(r.email || "");
    D(r.data);
    expiry.current = r.expiry || 0;
    R(true);
  }
  useEffect(() => {
    async function init() {
      try {
        const token =
          cloud && (await cloud.auth.getSession()).data.session?.access_token;
        const r = await api(token ? "oauth" : "load", { token });
        sync(r);
        if (!r.email && r.data.scans[0]) {
          Q(r.data.scans[0]);
          P(7);
        }
      } catch (e) {
        error(e);
        R(true);
      }
    }
    init();
    const timer = setInterval(() => {
      if (expiry.current && Date.now() >= expiry.current) location.reload();
    }, 10000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (msg) {
      const t = setTimeout(() => N(""), 5500);
      return () => clearTimeout(t);
    }
  }, [msg]);
  async function save(value: Data) {
    const r = await api("save", { data: value, account: email });
    sync(r);
  }
  function gate(fn: () => void) {
    if (email) fn();
    else {
      next.current = fn;
      O("Sign in");
    }
  }
  function go(i: number) {
    M(false);
    const move = () => {
      P(i);
      O("");
      window.scrollTo(0, 0);
    };
    if (i === 1 || i === 7 || (i === 4 && data.scans.length > 0)) move();
    else gate(move);
  }
  function open(s: Scan, demo = false) {
    Q(s);
    U(0);
    H(demo);
    go(7);
  }
  async function submit() {
    if (!resume.trim() || !jd.trim())
      return N("Add your resume and a job description first.");
    if (!email && data.scans.length)
      return gate(() => N("Signed in. Select Analyse match to continue."));
    const s = {
      id: id(),
      resume,
      jd,
      title: role(jd),
      date: now(),
      level: career(resume),
      name: filename || "Pasted resume",
    };
    B(true);
    try {
      await save({ ...data, scans: [s, ...data.scans] });
      open(s);
    } catch (e) {
      error(e);
    } finally {
      B(false);
    }
  }
  async function upload(f?: File) {
    G(false);
    if (!f) return;
    B(true);
    try {
      A(await parseFile(f));
      F(f.name);
      T(true);
    } catch {
      N("Choose a readable PDF or DOCX under 5 MB, or paste your text.");
    } finally {
      B(false);
    }
  }
  async function auth(form: FormData) {
    let address = String(form.get("email")),
      password = String(form.get("password")),
      register = modal === "Create account";
    B(true);
    try {
      let token;
      if (cloud) {
        const login = { email: await loginId(address), password };
        if (register) {
          const created = await fetch("/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(login),
          });
          if (!created.ok)
            throw Error((await created.json()).error || "Registration failed.");
        }
        const result = await cloud.auth.signInWithPassword(login);
        if (result.error) throw result.error;
        token = result.data.session?.access_token;
        if (!token) {
          O("Sign in");
          return N("Sign in to continue.");
        }
      }
      const r = await api(register ? "register" : "login", {
        email: cloud ? undefined : address,
        password: cloud ? undefined : password,
        token,
      });
      sync(r);
      O("");
      if (next.current) {
        const fn = next.current;
        next.current = null;
        fn();
      }
      N("Welcome to PrepAI");
    } catch (e) {
      error(e);
    } finally {
      B(false);
    }
  }
  function builder(v: Version = blankVersion(), review = false) {
    gate(() => {
      V(v);
      L("");
      P(2);
      O(review ? "Review profile links" : "");
      window.scrollTo(0, 0);
    });
  }
  async function saveVersion() {
    if (!draft.text.trim()) return N("Add your resume details first.");
    let v = {
      ...draft,
      root: draft.root || id(),
      id: id(),
      date: now(),
      name: draft.name || role(draft.text),
    };
    try {
      await save({ ...data, versions: [v, ...data.versions] });
      V(v);
      N("New version saved");
    } catch (e) {
      error(e);
    }
  }
  function track(
    title = "",
    desc = "",
    url = "",
    company = "",
    score?: number,
  ) {
    gate(() => {
      K({ ...blank(), title, jd: desc, url, company, score });
      O("Track job");
    });
  }
  async function saveJob(j: Job) {
    try {
      await save({
        ...data,
        jobs: [j, ...data.jobs.filter((x) => x.id !== j.id)],
      });
      O("");
      P(5);
      W(j.archived);
      N("Tracker updated");
    } catch (e) {
      error(e);
    }
  }
  const due = data.jobs
    .filter((x) => x.due && !x.archived && x.stage !== "Rejected")
    .sort((a, b) => a.due.localeCompare(b.due));
  function reminder() {
    return due.length ? (
      due.map((j) => (
        <button
          className="row"
          key={j.id}
          onClick={() => {
            K(j);
            O("Track job");
          }}
        >
          <Bell />
          {j.title} · {j.company}
          <small>{new Date(j.due).toLocaleString("en-IN")}</small>
        </button>
      ))
    ) : (
      <p>
        No reminders yet.{" "}
        <button className="link" onClick={() => go(5)}>
          Set a date in Job Tracker
        </button>
      </p>
    );
  }
  const preview = () =>
    open(
      {
        id: "demo",
        resume: sampleResume,
        jd: sampleJD,
        title: role(sampleJD),
        level: 2,
        date: now(),
        name: "Sample resume",
      },
      true,
    );
  function analyser() {
    return (
      <>
        <section className="hero">
          <div>
            <h1>Resume Analyser</h1>
            <p>
              See how well your resume matches a job description
              <br className="wide" /> and get personalised tips to improve it.
            </p>
          </div>
        </section>
        <div className="sectionTitle">
          <h2>New scan</h2>
          <button className="link" onClick={preview}>
            <PlayCircle />
            View sample report
          </button>
        </div>
        <div className="pair">
          <section className="card inputCard">
            <div className="fieldTitle">
              <span className="iconBox">
                <FileText />
              </span>
              <h3>Your resume</h3>
            </div>
            <div className="tabs">
              {["Upload file", "Paste text"].map((l, i) => (
                <button
                  key={l}
                  className={+paste === i ? "chosen" : ""}
                  onClick={() => T(!!i)}
                >
                  {l}
                </button>
              ))}
            </div>
            <input
              ref={file}
              hidden
              type="file"
              accept=".pdf,.docx"
              onChange={(e) => {
                upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {paste ? (
              <textarea
                className="entry"
                aria-label="Resume text"
                value={resume}
                placeholder="Paste your resume text here…"
                onChange={(e) => {
                  A(e.target.value);
                  F("");
                }}
                maxLength={60000}
              />
            ) : (
              <button
                className={"drop " + (drag ? "drag" : "")}
                onDragOver={(e) => {
                  e.preventDefault();
                  G(true);
                }}
                onDragLeave={() => G(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  upload(e.dataTransfer.files[0]);
                }}
                onClick={() => file.current?.click()}
              >
                <span className="upload">
                  <UploadCloud />
                </span>
                <strong>
                  {resume
                    ? filename || "Resume text added"
                    : "Drag & drop your resume here"}
                </strong>
                <span>
                  or <b>browse files</b>
                </span>
                <small>PDF or DOCX · Max 5 MB</small>
              </button>
            )}
            {paste && (
              <div className="meta">
                <small>{filename || resume.length + " characters"}</small>
                <button
                  onClick={() => {
                    A("");
                    F("");
                  }}
                >
                  Clear
                </button>
              </div>
            )}
          </section>
          <section className="card inputCard">
            <div className="fieldTitle">
              <span className="iconBox purple">
                <ClipboardList />
              </span>
              <h3>Job description</h3>
            </div>
            <div className="jd">
              <textarea
                maxLength={30000}
                aria-label="Job description"
                placeholder="Paste the job description here, including responsibilities, requirements and skills…"
                value={jd}
                onChange={(e) => J(e.target.value)}
              />
              <div className="meta">
                <small>{jd.length.toLocaleString()} characters</small>
                {jd ? (
                  <button onClick={() => J("")}>Clear</button>
                ) : (
                  <button onClick={() => J(sampleJD)}>Try sample JD</button>
                )}
              </div>
            </div>
          </section>
        </div>
        <div className="action">
          <button
            className="primary analyse"
            disabled={busy || !ready}
            onClick={submit}
          >
            <Sparkles />
            {busy ? "Processing…" : "Analyse match"}
            <ArrowRight />
          </button>
          <small>
            <ShieldCheck />
            {email
              ? "Your scans are private to your account."
              : "One free scan without signing in. Guest data expires with your session."}
          </small>
        </div>
      </>
    );
  }
  function history(limit = 999) {
    return data.scans.length ? (
      data.scans.slice(0, limit).map((s) => (
        <button className="row" key={s.id} onClick={() => open(s)}>
          <FileText />
          <span>
            {s.title}
            <small>
              {stamp(s.date)} · {s.name}
            </small>
          </span>
          <b>{analyse(s.resume, s.jd, s.level).score ?? "–"}%</b>
          <ChevronRight />
        </button>
      ))
    ) : (
      <p>
        No scans yet.{" "}
        <button className="link" onClick={() => go(1)}>
          Start a new scan
        </button>
      </p>
    );
  }
  function report(s: Scan) {
    let a = analyse(s.resume, s.jd, s.level);
    async function update(v: Scan) {
      if (!sample)
        await save({
          ...data,
          scans: data.scans.map((x) => (x.id === s.id ? v : x)),
        });
      Q(v);
    }
    let names = a.skills.flatMap((x) => x.names);
    return (
      <>
        <div className="sectionTitle">
          <div>
            <small>{sample ? "Sample report" : stamp(s.date)}</small>
            <h2>{s.title}</h2>
          </div>
          <button
            className="secondary"
            onClick={() => {
              A(s.resume);
              J(s.jd);
              F(s.name);
              T(true);
              go(1);
            }}
          >
            Edit inputs
          </button>
        </div>
        <div className="report">
          <section className="card">
            <h3>Match score</h3>
            <div
              className="ring"
              style={{
                background:
                  "conic-gradient(var(--green) " +
                  (a.score || 0) +
                  "%,#e7efed 0)",
              }}
            >
              <strong>{a.score === null ? "–" : a.score + "%"}</strong>
            </div>
            <p>
              {a.score === null
                ? "Add a detailed job description with recognisable technical skills."
                : "PrepAI estimate · rule-based"}
            </p>
            <select
              aria-label="Career stage"
              value={s.level}
              onChange={(e) =>
                update({ ...s, level: +e.target.value }).catch(error)
              }
            >
              {levels.map((x, i) => (
                <option key={x} value={i}>
                  {x}
                </option>
              ))}
            </select>
            {a.breakdown.map((x) => (
              <div className="bar" key={x.label}>
                {x.label} <b>{x.pct === null ? "N/A" : x.pct + "%"}</b>
                <progress value={x.pct || 0} max="100" />
                <small>{Math.round(x.weight)}% weight</small>
              </div>
            ))}
            <button
              className="primary"
              onClick={() =>
                builder(
                  {
                    ...blankVersion(),
                    name: s.title,
                    text: tailor(s.resume, s.jd, s.highlights),
                  },
                  true,
                )
              }
            >
              <Sparkles />
              Tailor resume
            </button>
            {!sample && (
              <button
                className="secondary"
                onClick={() => {
                  searchId.current++;
                  selectResume(s.id);
                  Y("");
                  C("");
                  SetResults([]);
                  SetStatus("");
                  go(4);
                }}
              >
                <Search />
                Find matching jobs
              </button>
            )}
            <button
              className="secondary"
              onClick={() => track(s.title, s.jd, "", "", a.score ?? undefined)}
            >
              <Bookmark />
              Track job
            </button>
          </section>
          <section className="card">
            <div className="tabs">
              {["Report", "Job description", "Resume"].map((t, i) => (
                <button
                  key={i}
                  className={tab === i ? "chosen" : ""}
                  onClick={() => U(i)}
                >
                  {t}
                </button>
              ))}
            </div>
            {tab ? (
              <div className="paper">
                {(tab === 1 ? s.jd : s.resume)
                  .split(
                    names.length
                      ? new RegExp("(" + pattern(names).source + ")", "gi")
                      : /($^)/,
                  )
                  .map((t, i) =>
                    i % 2 ? (
                      <mark
                        key={i}
                        className={
                          a.skills.find((x) => pattern(x.names).test(t))?.cv
                            ? "yes"
                            : ""
                        }
                      >
                        {t}
                      </mark>
                    ) : (
                      t
                    ),
                  )}
              </div>
            ) : (
              <>
                <h3>Recommended improvements</h3>
                {a.tips.slice(0, 4).map((t) => (
                  <p className="tip" key={t}>
                    <CircleAlert />
                    {t}
                  </p>
                ))}
                <h3>AI resume review</h3>
                {s.ai ? (
                  <p className="paper">{s.ai}</p>
                ) : (
                  <>
                    <p>
                      Compare job requirements with your experience. The score
                      uses role and career-stage rules.
                    </p>
                    {cloud && (
                      <>
                        <p>
                          Run AI review sends up to six resume excerpts and
                          three job excerpts to PrepAI’s Supabase model. Tailor
                          resume uses the findings to prioritise relevant
                          bullets.
                        </p>
                        <button
                          className="primary"
                          disabled={busy}
                          onClick={async () => {
                            B(true);
                            try {
                              const review = await semanticReview(
                                s.resume,
                                s.jd,
                              );
                              await update({ ...s, ...review });
                            } catch (e) {
                              if (fallback) {
                                try {
                                  await update({
                                    ...s,
                                    ai: await localReview(
                                      s.resume,
                                      s.jd,
                                      false,
                                    ),
                                  });
                                } catch {
                                  error(e);
                                }
                              } else error(e);
                            } finally {
                              B(false);
                            }
                          }}
                        >
                          <Sparkles />
                          {busy ? "Reviewing…" : "Run AI review"}
                        </button>
                        <label className="inline">
                          <input
                            type="checkbox"
                            checked={fallback}
                            onChange={(e) => Z(e.target.checked)}
                          />
                          If unavailable, try my browser’s installed model
                          automatically
                        </label>
                      </>
                    )}
                    <p>
                      For an on-device review, use an installed browser model.
                    </p>
                    {typeof window !== "undefined" &&
                      ["localhost", "127.0.0.1"].includes(
                        location.hostname,
                      ) && (
                        <label className="inline">
                          <input
                            type="checkbox"
                            checked={fallback}
                            onChange={(e) => Z(e.target.checked)}
                          />
                          Allow fallback to local Ollama with resume and job
                          text
                        </label>
                      )}
                    <button
                      disabled={busy}
                      className="secondary"
                      onClick={async () => {
                        B(true);
                        try {
                          await update({
                            ...s,
                            ai: await localReview(s.resume, s.jd, fallback),
                          });
                        } catch (e) {
                          error(e);
                        } finally {
                          B(false);
                        }
                      }}
                    >
                      <Sparkles />
                      {busy ? "Reviewing…" : "Run local review"}
                    </button>
                  </>
                )}
                <h3>Skills comparison</h3>
                <div className="skills">
                  <b>Skill</b>
                  <b>Resume</b>
                  <b>JD</b>
                </div>
                {a.skills.map((x) => (
                  <div className="skills" key={x.name}>
                    <span>
                      {x.name}
                      <small>
                        {x.soft ? "Soft skill" : "Technical skill"}
                        {x.evidence ? " · " + x.evidence.slice(0, 90) : ""}
                      </small>
                    </span>
                    <b className={x.cv ? "green" : "red"}>
                      {x.cv || "Missing"}
                    </b>
                    <span>{x.jd}</span>
                  </div>
                ))}
                <h3>Resume checks</h3>
                {a.checks.map(([t, ok]) => (
                  <p className="tip" key={t}>
                    {ok ? <Check className="green" /> : <CircleAlert />}
                    {t} · {ok ? "Detected" : "Check manually"}
                  </p>
                ))}
                <p>
                  Text checks only. Visual layout and font size haven’t been
                  assessed.
                </p>
              </>
            )}
          </section>
        </div>
      </>
    );
  }

  function editor() {
    const patch = (x: Partial<Version>) => V({ ...draft, ...x });
    const previous = data.versions.find((v) => v.id === compare);
    return (
      <>
        <div className="sectionTitle">
          <h2>Resume Builder</h2>
          <button className="link" onClick={() => O("Build from scratch")}>
            <Plus />
            Build from scratch
          </button>
        </div>
        <div className="pair">
          <section className="card form">
            <input
              placeholder="Resume name"
              value={draft.name}
              onChange={(e) => patch({ name: e.target.value })}
            />
            <small>
              Use a separate line for your name, section headings and each
              bullet. Start bullets with a dash.
            </small>
            <button
              className="secondary"
              onClick={() => O("Review profile links")}
            >
              <ExternalLink />
              Profile links ({(draft.links ?? detected(draft.text)).length})
            </button>
            <textarea
              className="edit"
              value={draft.text}
              placeholder="Type or paste your resume, or choose Build from scratch…"
              onChange={(e) => {
                const text = e.target.value;
                const before = detected(draft.text),
                  after = detected(text);
                patch({
                  text,
                  ...(draft.links && before.join() !== after.join()
                    ? {
                        links: [
                          ...new Set([
                            ...draft.links.filter(
                              (url) => !before.includes(url),
                            ),
                            ...after,
                          ]),
                        ].slice(0, 12),
                      }
                    : {}),
                });
              }}
            />
            <div className="tools">
              <button className="primary" onClick={saveVersion}>
                Save version
              </button>
              <button
                className="secondary"
                onClick={() => file.current?.click()}
              >
                Import
              </button>
              <input
                hidden
                ref={file}
                type="file"
                accept=".pdf,.docx"
                onChange={async (e) => {
                  let f = e.target.files?.[0];
                  if (f)
                    try {
                      patch({
                        text: await parseFile(f),
                        name: f.name,
                        links: undefined,
                      });
                      O("Review profile links");
                    } catch {
                      N("Could not read this document.");
                    }
                }}
              />
            </div>
          </section>
          <section className="card form">
            <select
              aria-label="Compare version"
              value={compare}
              onChange={(e) => L(e.target.value)}
            >
              <option value="">Live preview</option>
              {data.versions.map((v) => (
                <option key={v.id} value={v.id}>
                  Compare · {v.name} · {new Date(v.date).toLocaleString()}
                </option>
              ))}
            </select>
            <ResumePreview
              value={previous || draft}
              compare={!!previous}
              ask={() => O("Review profile links")}
              onError={error}
            />
            {previous ? (
              <button
                className="secondary"
                onClick={() => {
                  V(previous);
                  L("");
                  N("Restored to editor. Save as a new version to keep it.");
                }}
              >
                <RotateCcw />
                Restore to editor
              </button>
            ) : null}
          </section>
        </div>
      </>
    );
  }
  const [selected, selectResume] = useState("");
  const [board, setBoard] = useState("");
  const [limit, setLimit] = useState(25);
  const [alerts, setAlerts] = useState("");
  const [feedInfo, setFeedInfo] = useState("");
  const currentResume =
    selected === "none"
      ? ""
      : selected || data.versions[0]?.id || data.scans[0]?.id || "";
  const searchId = useRef(0);
  async function searchJobs() {
    const request = ++searchId.current;
    SetStatus("Checking job listings…");
    setLimit(25);
    setBoard("");
    SetResults([]);
    try {
      const added = alertListings(alerts);
      const res = await fetch("/api/jobs").catch(() => null);
      const listings = res?.ok ? await res.json() : [];
      if (request !== searchId.current) return;
      if (!res?.ok && !added.length) throw Error();
      setFeedInfo(
        !res?.ok
          ? "Live search is unavailable. Showing imported listings."
          : res.headers.get("X-Board-Search") === "disabled"
            ? "Automatic board searches are not connected. Add listings below to rank them alongside employer results."
            : res.headers.get("X-Board-Search") === "empty"
              ? "No indexed results returned today."
              : "Indexed listings may expire. Check the original posting before applying.",
      );
      const words = query.toLowerCase().split(/\s+/).filter(Boolean);
      const source =
        data.versions.find((v) => v.id === currentResume)?.text ||
        data.scans.find((s) => s.id === currentResume)?.resume;
      const place = (s: string) =>
        s.toLowerCase().replace("bangalore", "bengaluru").trim();
      const unique = new Map<string, any>();
      for (const item of [...listings, ...added]) {
        const url = new URL(item.url);
        for (const key of [...url.searchParams.keys()])
          if (/^(utm_|trk$|refId$|trackingId$)/i.test(key))
            url.searchParams.delete(key);
        url.hash = "";
        if (
          !unique.has(url.href) ||
          (!item.summary && unique.get(url.href).summary)
        )
          unique.set(url.href, item);
      }
      const matches = [...unique.values()]
        .filter(
          (x: any) =>
            (place(city) === "india" ||
              place(
                x.city + (x.summary ? " " + x.title + " " + x.description : ""),
              ).includes(place(city))) &&
            words.every((w) =>
              pattern([w]).test(x.title + " " + x.description),
            ),
        )
        .map((x: any) => ({
          ...x,
          rank: words.filter((w) => pattern([w]).test(x.title)).length,
        }))
        .sort((a: any, b: any) => b.rank - a.rank);
      const found = [];
      const cv = terms(source || "");
      for (const x of matches) {
        if (found.length % 20 === 0) {
          if (request !== searchId.current) return;
          SetStatus(
            "Matching " + found.length + " of " + matches.length + " listings…",
          );
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
        const jd = x.title + "\n" + x.description;
        const a = source && x.description ? analyse(source, jd) : null;
        const shared = source ? overlap(cv, x.title, x.description) : null;
        found.push({
          ...x,
          jd,
          score: a?.score ?? undefined,
          overlap: shared?.weight || 0,
          hits:
            shared && a?.score == null
              ? shared.words.length
                ? "Shared terms · " + shared.words.join(", ")
                : "Limited detail · no shared terms found"
              : a?.skills
                  .filter((s) => s.cv)
                  .slice(0, 4)
                  .map((s) => s.name)
                  .join(", "),
        });
      }
      if (request !== searchId.current) return;
      found.sort(
        (a: any, b: any) =>
          (b.score ?? -1) - (a.score ?? -1) ||
          b.overlap - a.overlap ||
          b.rank - a.rank,
      );
      SetResults(found);
      SetStatus(
        found.length
          ? found.length +
              " jobs across " +
              new Set(found.map((x) => x.source)).size +
              " sources" +
              (source
                ? " · Ranked by resume match"
                : " · Select or save a resume for match scores")
          : "No matches. Try fewer keywords or leave the location blank.",
      );
    } catch {
      if (request === searchId.current)
        SetStatus(
          "Employer feeds are unavailable. Use the external searches above.",
        );
    }
  }
  function jobs() {
    const term = query.trim() || "Software Engineer";
    const indexed = (site: string) =>
      "https://www.google.com/search?q=" +
      encodeURIComponent(
        "site:" + site + " " + term + " " + (city.trim() || "India") + " jobs",
      );
    const q = encodeURIComponent(term),
      l = encodeURIComponent(city || "India"),
      slug = (s: string) =>
        s
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
    const place = slug(city || "india").replace("bengaluru", "bangalore"),
      jobSlug = slug(term);
    const platforms: Record<string, string> = {
      LinkedIn:
        "https://www.linkedin.com/jobs/search/?keywords=" +
        q +
        "&location=" +
        l,
      Naukri: /[+#]/.test(term)
        ? indexed("naukri.com/job-listings")
        : "https://www.naukri.com/" + jobSlug + "-jobs-in-" + place,
      Indeed: "https://in.indeed.com/jobs?q=" + q + "&l=" + l,
      Wellfound: indexed("wellfound.com/jobs"),
      Instahyre: indexed("instahyre.com"),
      Internshala: indexed("internshala.com"),
      Cutshort: indexed("cutshort.io/job"),
      "Company careers":
        "https://www.google.com/search?q=" +
        encodeURIComponent(
          "(site:jobs.lever.co OR site:job-boards.greenhouse.io OR site:jobs.ashbyhq.com) " +
            term +
            " " +
            (city || "India"),
        ),
    };
    return (
      <>
        <h2>Find Jobs</h2>
        <section className="card form">
          <p>
            Choose a resume and select Search. Leave both filters blank to rank
            all available jobs. Scores use the available text, which may be
            incomplete.
          </p>
          <select
            aria-label="Choose resume for ranking"
            value={currentResume || "none"}
            onChange={(e) => {
              searchId.current++;
              selectResume(e.target.value);
              SetResults([]);
              SetStatus("");
            }}
          >
            <option value="none">Browse without a resume</option>
            {data.scans.map((s) => (
              <option key={s.id} value={s.id}>
                Scan · {s.title}
              </option>
            ))}
            {data.versions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} · {stamp(v.date)}
              </option>
            ))}
          </select>
          <form
            className="tools"
            onSubmit={(e) => {
              e.preventDefault();
              searchJobs();
            }}
          >
            <input
              placeholder="Job title or skill"
              value={query}
              onChange={(e) => {
                searchId.current++;
                Y(e.target.value);
                SetResults([]);
                SetStatus("");
              }}
            />
            <input
              placeholder="City or remote"
              value={city}
              onChange={(e) => {
                searchId.current++;
                C(e.target.value);
                SetResults([]);
                SetStatus("");
              }}
            />
            <button className="primary">
              <Search />
              Search
            </button>
          </form>
          <p>{feedInfo}</p>
          <details>
            <summary>Add listings from job alerts</summary>
            <p>
              Paste your own listings from LinkedIn, Naukri, Indeed, Wellfound,
              Instahyre, Internshala or Cutshort. Use one field per line and
              separate jobs with a line containing --- . Imported text stays in
              this tab until you scan or save a job.
            </p>
            <textarea
              aria-label="Job listings"
              maxLength={250000}
              value={alerts}
              placeholder={
                "Job title\nCompany\nCity\nJob description and skills\nListing URL"
              }
              onChange={(e) => {
                searchId.current++;
                setAlerts(e.target.value);
                SetResults([]);
                SetStatus("");
              }}
            />
            <button
              className="secondary"
              onClick={searchJobs}
              disabled={!alertListings(alerts).length}
            >
              Rank with {alertListings(alerts).length} imported jobs
            </button>
          </details>
          <details>
            <summary>Search externally</summary>
            <p>
              Open a search for {term} in {city || "India"}. Indexed searches
              use Google and may include expired listings. Save a listing with
              its URL in Job Tracker.
            </p>
            <div className="pair">
              {Object.entries(platforms).map(([name, url]) => (
                <a
                  className="row"
                  href={url}
                  key={name}
                  target="_blank"
                  rel="noreferrer"
                >
                  {name}
                  <small>
                    {url.includes("google.com/")
                      ? "Indexed search"
                      : "Direct search"}
                  </small>
                  <ArrowUpRight />
                </a>
              ))}
            </div>
            <p>
              If a direct search is blocked, try indexed listings on{" "}
              <a
                className="link"
                target="_blank"
                rel="noreferrer"
                href={indexed("linkedin.com/jobs/view")}
              >
                LinkedIn
              </a>
              ,{" "}
              <a
                className="link"
                target="_blank"
                rel="noreferrer"
                href={indexed("naukri.com/job-listings")}
              >
                Naukri
              </a>{" "}
              or{" "}
              <a
                className="link"
                target="_blank"
                rel="noreferrer"
                href={indexed("in.indeed.com/viewjob")}
              >
                Indeed
              </a>
              .
            </p>
            <button className="link" onClick={() => track(term)}>
              Track an external listing
            </button>
          </details>
          <p>{status}</p>
          {currentResume && results.some((x) => x.score == null) && (
            <small>
              Jobs without enough skill detail for a percentage appear after
              scored matches, ranked by terms shared with your resume.
            </small>
          )}
          {results.length > 0 && (
            <select
              aria-label="Filter by job source"
              value={board}
              onChange={(e) => {
                setBoard(e.target.value);
                setLimit(25);
              }}
            >
              <option value="">All sources ({results.length})</option>
              {sources.map((name) => (
                <option key={name} value={name}>
                  {name} ({results.filter((x) => x.source === name).length})
                </option>
              ))}
            </select>
          )}
          {results
            .filter((x) => !board || x.source === board)
            .slice(0, limit)
            .map((x) => (
              <div key={x.url} className="row jobRow">
                <a
                  className="jobInfo"
                  href={x.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <strong>{x.title} ↗</strong>
                  <small>
                    {x.source} · {x.company ? x.company + " · " : ""}
                    {x.city}
                    {x.summary ? " · Search excerpt" : ""}
                    {x.score != null ? " · " + x.score + "% match" : ""}
                  </small>
                  <small>{x.hits}</small>
                </a>
                <details>
                  <summary>View details</summary>
                  <p>{x.description}</p>
                </details>
                <div className="jobActions">
                  <button
                    className="secondary"
                    onClick={() => {
                      A(
                        data.versions.find((v) => v.id === currentResume)
                          ?.text ||
                          data.scans.find((s) => s.id === currentResume)
                            ?.resume ||
                          "",
                      );
                      T(!!currentResume);
                      F("");
                      J(x.jd);
                      go(1);
                    }}
                  >
                    <ScanLine />
                    Scan
                  </button>
                  <button
                    className="primary"
                    onClick={() =>
                      track(x.title, x.jd, x.url, x.company, x.score)
                    }
                  >
                    <Bookmark />
                    Save job
                  </button>
                </div>
              </div>
            ))}
          {board && !results.some((x) => x.source === board) && (
            <p>No {board} matches in this search.</p>
          )}
          {results.filter((x) => !board || x.source === board).length >
            limit && (
            <button className="secondary" onClick={() => setLimit(limit + 25)}>
              Show more jobs
            </button>
          )}
          <button
            className="link"
            onClick={() =>
              navigator.clipboard
                .writeText(query + " " + (city || "India"))
                .then(() => N("Search copied"))
                .catch(error)
            }
          >
            Copy search
          </button>
        </section>
      </>
    );
  }
  function tracker() {
    return (
      <>
        <div className="sectionTitle">
          <h2>Job Tracker</h2>
          <div className="tools">
            <button className="secondary" onClick={() => W(!archive)}>
              <Archive />
              {archive ? "Back" : "Archived"}
            </button>
            <button className="primary" onClick={() => track()}>
              <Plus />
              Add job
            </button>
          </div>
        </div>
        <div className="board">
          {stages.map((t) => {
            let list = data.jobs.filter(
              (j) => j.stage === t && j.archived === archive,
            );
            return (
              <section
                key={t}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  let j = data.jobs.find(
                    (x) => x.id === e.dataTransfer.getData("text/plain"),
                  );
                  if (j) {
                    K({ ...j, stage: t });
                    O("Track job");
                  }
                }}
              >
                <h3>
                  {t} · {list.length}
                </h3>
                {list.map((j) => (
                  <button
                    className="card"
                    draggable
                    onDragStart={(e) =>
                      e.dataTransfer.setData("text/plain", j.id)
                    }
                    key={j.id}
                    onClick={() => {
                      K(j);
                      O("Track job");
                    }}
                  >
                    {j.title}
                    <small>
                      {j.company} {j.score != null && "· " + j.score + "%"}
                    </small>
                    {j.due && (
                      <small>{new Date(j.due).toLocaleString("en-IN")}</small>
                    )}
                  </button>
                ))}
              </section>
            );
          })}
        </div>
      </>
    );
  }
  function dialog() {
    if (modal === "Track job" && job) {
      const patch = (x: Partial<Job>) => K({ ...job, ...x });
      return (
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            saveJob(job);
          }}
        >
          {(["title", "company", "url", "salary"] as const).map((key, i) => (
            <label key={key}>
              {["Job title", "Company", "Job URL", "Salary (INR)"][i]}
              <input
                required={i < 2}
                type={i === 2 ? "url" : "text"}
                value={job[key]}
                onChange={(e) => patch({ [key]: e.target.value })}
              />
            </label>
          ))}
          {job.url.match(/^https?:\/\//i) && (
            <a href={job.url} className="link" target="_blank" rel="noreferrer">
              Open application <ExternalLink />
            </a>
          )}
          <label>
            Status
            <select
              value={job.stage}
              onChange={(e) => patch({ stage: e.target.value })}
            >
              {stages.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Submitted resume
            <select
              value={job.version}
              onChange={(e) => patch({ version: e.target.value })}
            >
              <option value="">Select a version</option>
              {data.versions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} · {new Date(v.date).toLocaleString()}
                </option>
              ))}
            </select>
          </label>
          {job.version && (
            <button
              type="button"
              className="link"
              onClick={() =>
                builder(data.versions.find((v) => v.id === job.version))
              }
            >
              Open submitted version
            </button>
          )}
          <label>
            Reminder (local time)
            <input
              type="datetime-local"
              value={job.due}
              onChange={(e) => patch({ due: e.target.value })}
            />
          </label>
          <label>
            Job description
            <textarea
              value={job.jd}
              onChange={(e) => patch({ jd: e.target.value })}
            />
          </label>
          <label>
            Notes
            <textarea
              value={job.notes}
              onChange={(e) => patch({ notes: e.target.value })}
            />
          </label>
          <div className="tools">
            <button className="primary">
              {job.stage === "Applied" ? "Confirm application" : "Save job"}
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => patch({ archived: !job.archived })}
            >
              {job.archived ? "Restore" : "Archive"}
            </button>
          </div>
        </form>
      );
    }
    if (modal === "Review profile links")
      return (
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              const links = readProfiles(new FormData(e.currentTarget));
              V({ ...draft, links });
              O("");
              N("Profile links updated. Your resume is ready to download.");
            } catch (e) {
              error(e);
            }
          }}
        >
          <ProfileFields links={draft.links ?? detected(draft.text)} />
          <button className="primary">Use these details</button>
        </form>
      );
    if (modal === "Build from scratch")
      return (
        <form
          className="form"
          onSubmit={async (e) => {
            e.preventDefault();
            let f = new FormData(e.currentTarget);
            let links: string[];
            try {
              links = readProfiles(f);
            } catch (e) {
              error(e);
              return;
            }
            const description = String(f.get("targetJD") || "").trim();
            f.delete("targetJD");
            const skills = String(f.get("Technical skills") || "").trim();
            const target = String(f.get("Target role") || "").trim();
            if (!String(f.get("Summary") || "").trim() && skills && target)
              f.set(
                "Summary",
                "Seeking a " +
                  target +
                  " role. Core skills include " +
                  skills.replace(/\.$/, "") +
                  ".",
              );
            const fullName = String(f.get("Full name")).trim();
            if (!fullName) {
              N("Enter your name to start the resume.");
              return;
            }
            const contactFields = [
              "Full name",
              "Email",
              "Second email",
              "Phone",
              "Location",
            ];
            const header = contactFields
              .map((k) => String(f.get(k) || "").trim())
              .filter(Boolean)
              .join("\n");
            for (const k of contactFields) f.delete(k);
            let text = [
              header,
              ...Array.from(f.entries())
                .filter(([, v]) => String(v).trim())
                .map(([k, v]) => k + "\n" + v),
            ].join("\n\n");
            if (description) {
              B(true);
              try {
                const review = await semanticReview(text, description);
                text = tailor(
                  text,
                  target ? target + "\n" + description : description,
                  review.highlights,
                );
                N(
                  "Draft tailored using your details. Review it before applying.",
                );
              } catch {
                N("AI unavailable. Created a draft from your details.");
              } finally {
                B(false);
              }
            }
            V({
              ...blankVersion(),
              name: fullName + " resume",
              text,
              links: [...new Set([...links, ...detected(text)])].slice(0, 12),
            });
            O("");
          }}
        >
          <small>
            Fill in the sections you want. Leave the others blank. Creating a
            draft replaces the current editor text, so save any work you want to
            keep first.
          </small>
          <div className="pair">
            {[
              "Full name",
              "Target role",
              "Email",
              "Second email",
              "Phone",
              "Location",
            ].map((k) => (
              <label key={k}>
                {k}
                <input
                  name={k}
                  required={k === "Full name"}
                  type={
                    k.includes("mail")
                      ? "email"
                      : k === "Phone"
                        ? "tel"
                        : "text"
                  }
                />
              </label>
            ))}
          </div>
          <ProfileFields />
          <small>
            Use a blank line between roles, degrees or projects. Start each
            achievement with a dash. Put dates and location on one line
            separated by |.
          </small>
          {Object.entries({
            Summary: "A brief introduction or career objective",
            Experience:
              "Software Engineer\nExample Labs\nJan 2023 – Present | Pune\n- Reduced API latency by 30%",
            "Technical skills":
              "Languages: Java, Python\nFrameworks: Spring Boot, Django",
            Education:
              "B.Tech, Computer Science · 8.5 CGPA\nExample University\n2019 – 2023",
            Projects:
              "Project name | https://example.com\n- Tech used: Java, SQL\n- What you built and the result",
            Achievements: "- Awards, contests or rankings",
            Coursework: "Relevant subjects",
            Certifications: "Credential, issuer and date",
          }).map(([k, hint]) => (
            <label key={k}>
              {k}
              <textarea placeholder={hint} name={k} />
            </label>
          ))}
          {cloud && (
            <label>
              Job description for AI tailoring (optional)
              <textarea
                name="targetJD"
                placeholder="Start with the job title. Leave blank for a standard draft."
              />
              <small>
                Adding a description sends selected excerpts to Supabase for AI
                matching.
              </small>
            </label>
          )}
          <button disabled={busy} className="primary">
            {busy ? "Building…" : "Create draft"}
          </button>
        </form>
      );
    if (modal === "Notifications") return reminder();
    if (modal === "Help")
      return (
        <>
          <p>
            Upload a text-based PDF or DOCX, or paste your resume. Add the full
            job description and select Analyse match. You can adjust the career
            stage in your report.
          </p>
          <p>
            Guests get one scan per session. It is saved to your account when
            you sign in and otherwise expires after 30 minutes of inactivity or
            two hours total.
          </p>
          <p>
            Scores are estimates based on recognised terms. Check all
            suggestions before applying.
          </p>
          <button className="link" onClick={preview}>
            View sample report
          </button>
        </>
      );
    if (modal === "Account")
      return (
        <>
          <p>{cloud ? "Signed in to your personal workspace" : email}</p>
          <button
            className="secondary"
            onClick={async () => {
              await cloud?.auth.signOut();
              await api("logout");
              location.reload();
            }}
          >
            <LogOut />
            Sign out
          </button>
        </>
      );
    return (
      <form className="form" action={auth}>
        <p>
          {data.scans.length
            ? "Your guest report will be saved to your account."
            : "Save your resumes, track applications and run more scans."}
        </p>
        <p>
          Your email is only a login name. Save your password. PrepAI sends no
          verification or password reset emails.
        </p>
        <label>
          Email
          <input type="email" name="email" required autoComplete="email" />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            minLength={8}
            autoComplete={
              modal === "Sign in" ? "current-password" : "new-password"
            }
            required
            placeholder="At least 8 characters"
          />
        </label>
        <button className="primary" disabled={busy}>
          {modal}
        </button>
        <button
          className="link"
          type="button"
          onClick={() => O(modal === "Sign in" ? "Create account" : "Sign in")}
        >
          {modal === "Sign in"
            ? "New to PrepAI? Create account"
            : "Already registered? Sign in"}
        </button>
      </form>
    );
  }
  return (
    <div
      className={"shell " + (mobile ? "show " : "") + (small ? "small" : "")}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          O("");
          M(false);
        }
      }}
    >
      {mobile && (
        <button
          aria-label="Close navigation"
          className="veil"
          onClick={() => M(false)}
        />
      )}
      <aside>
        <button className="brand" onClick={() => go(1)}>
          <span className="logo">
            <svg viewBox="0 0 40 40" fill="none">
              <path d="M6 17L34 6 24 34 18 23 30 10 14 21Z" fill="white" />
            </svg>
          </span>
          <span>
            Prep<b>AI</b>
          </span>
        </button>
        <nav>
          {nav.map((n, i) => {
            let Icon = icons[i];
            return (
              <div key={i}>
                {(i === 0 || i === 1 || i === 4) && (
                  <small className="navGroup">
                    <button onClick={() => go(i)}>
                      {i === 0
                        ? "Workspace"
                        : i === 1
                          ? "Resume tools"
                          : "Job search"}
                    </button>
                  </small>
                )}
                <button
                  title={n}
                  className={(page === 7 ? 1 : page) === i ? "active" : ""}
                  onClick={() => go(i)}
                >
                  <Icon />
                  <span>{n}</span>
                </button>
              </div>
            );
          })}
        </nav>
        <div className="bottom">
          <button title="Help" onClick={() => O("Help")}>
            <HelpCircle />
            <span>Help & support</span>
          </button>
          <button
            className="profile"
            onClick={() => {
              next.current = null;
              O(email ? "Account" : "Sign in");
            }}
          >
            <i>{email && !cloud ? email[0].toUpperCase() : <UserRound />}</i>
            <span>
              {email
                ? cloud
                  ? "Signed in"
                  : email.split("@")[0]
                : "Guest user"}
              <small>{email ? "My account" : "Sign in to save progress"}</small>
            </span>
            <ChevronRight />
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header>
          <button
            aria-label="Toggle sidebar"
            onClick={() => (innerWidth < 850 ? M(true) : S(!small))}
          >
            <PanelLeft />
          </button>
          <button className="crumb" onClick={() => go(0)}>
            Workspace <ChevronRight />
          </button>
          <strong>{nav[page] || "Match Report"}</strong>
          <div className="spacer" />
          <button
            className="bell"
            aria-label="Notifications"
            onClick={() => O("Notifications")}
          >
            <Bell />
            {due.length > 0 && <i />}
          </button>
          <button
            className="signin"
            onClick={() => {
              next.current = null;
              O(email ? "Account" : "Sign in");
            }}
          >
            {email ? "Account" : "Sign in"}
            <ArrowRight />
          </button>
        </header>
        <main>
          {page === 1 ? (
            analyser()
          ) : page === 7 && scan ? (
            report(scan)
          ) : page === 2 ? (
            editor()
          ) : page === 4 ? (
            jobs()
          ) : page === 5 ? (
            tracker()
          ) : page === 3 ? (
            <>
              <div className="sectionTitle">
                <h2>My Resumes</h2>
                <button className="primary" onClick={() => builder()}>
                  <Plus />
                  New resume
                </button>
              </div>
              <section className="card">
                {!data.versions.length && (
                  <p>Save a version in the builder to start your library.</p>
                )}
                {data.versions.map((v) => (
                  <button className="row" key={v.id} onClick={() => builder(v)}>
                    <FileText />
                    {v.name}
                    <small>{new Date(v.date).toLocaleString()}</small>
                    <ChevronRight />
                  </button>
                ))}
              </section>
            </>
          ) : page === 6 ? (
            <>
              <h2>Scan History</h2>
              <section className="card">{history()}</section>
            </>
          ) : (
            <>
              <div className="sectionTitle">
                <h2>Dashboard</h2>
                <button className="primary" onClick={() => go(1)}>
                  <Plus />
                  New scan
                </button>
              </div>
              <div className="pair">
                <section className="card">
                  <h3>
                    <button className="sectionLink" onClick={() => go(6)}>
                      Recent scans <ChevronRight />
                    </button>
                  </h3>
                  {history(4)}
                </section>
                <section className="card">
                  <h3>
                    <button
                      className="sectionLink"
                      onClick={() => O("Notifications")}
                    >
                      Reminders <ChevronRight />
                    </button>
                  </h3>
                  {reminder()}
                </section>
              </div>
              <section className="card">
                <h3>
                  <button className="sectionLink" onClick={() => go(5)}>
                    Applications <ChevronRight />
                  </button>
                </h3>
                {stages.map((t) => (
                  <button key={t} className="row" onClick={() => go(5)}>
                    {t}
                    <b>
                      {
                        data.jobs.filter((j) => j.stage === t && !j.archived)
                          .length
                      }
                    </b>
                  </button>
                ))}
              </section>
            </>
          )}
        </main>
      </div>
      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) O("");
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            className={
              "card modal" + (modal === "Build from scratch" ? " scratch" : "")
            }
          >
            <div className="sectionTitle">
              <h2>{modal}</h2>
              <button aria-label="Close" onClick={() => O("")}>
                <X />
              </button>
            </div>
            {dialog()}
          </section>
        </div>
      )}
      {msg && (
        <button className="toast" role="status" onClick={() => N("")}>
          {msg}
          <X />
        </button>
      )}
    </div>
  );
}
