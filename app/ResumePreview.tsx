"use client";
import { useEffect, useState } from "react";
import { Download, Maximize2, X } from "lucide-react";
import type { Version } from "./engine";
import { label, webLink } from "./resume";
import type { generatePDF } from "./exportResume";

export function ProfileFields({ links = [] }: { links?: string[] }) {
  const urls = links.map(webLink).filter(Boolean);
  return (
    <fieldset className="profiles">
      <legend>Profile links</legend>
      <small>
        Optional. Check each URL before generating your resume. Leave a field
        blank to omit it.
      </small>
      {["GitHub", "LinkedIn", "LeetCode"].map((name, i) => {
        const idx = urls.findIndex((url) => label(url) === name);
        return (
          <label key={name}>
            {name}
            <input
              name={"profile-" + name}
              defaultValue={idx < 0 ? "" : urls.splice(idx, 1)[0]}
              autoComplete="off"
              inputMode="url"
              placeholder={
                [
                  "https://github.com/username",
                  "https://www.linkedin.com/in/username",
                  "https://leetcode.com/u/username/",
                ][i]
              }
            />
          </label>
        );
      })}
      <label>
        Other coding profiles or portfolio
        <textarea
          name="profile-Other"
          defaultValue={urls.join("\n")}
          placeholder="One link per line, e.g. https://codeforces.com/profile/username"
        />
      </label>
    </fieldset>
  );
}
export function ResumePreview({
  value,
  compare,
  ask,
  onError,
}: {
  value: Version;
  compare: boolean;
  ask: () => void;
  onError: (e: any) => void;
}) {
  const { text, links, name } = value;
  type Result = Awaited<ReturnType<typeof generatePDF>>;
  const [result, setResult] = useState<{
    pdf: Result;
    text: string;
    links?: string[];
  }>();
  const [failed, fail] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [expanded, expand] = useState(false);
  const pdf =
    result?.text === text && result.links === links ? result.pdf : null;
  useEffect(() => {
    let cancelled = false;
    fail(false);
    if (!text.trim()) {
      setResult(undefined);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const { generatePDF } = await import("./exportResume");
        const pdf = await generatePDF(text, links, () => cancelled);
        if (!cancelled) setResult({ pdf, text, links });
      } catch (e) {
        if (!cancelled) {
          console.error(e);
          fail(true);
        }
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text, links]);
  async function download(kind: string) {
    if (!pdf) return;
    if (!links) {
      ask();
      return;
    }
    setDownloading(true);
    try {
      const { word, saveBlob } = await import("./exportResume");
      const file = (name || "Resume").replace(/\.(docx|pdf)$/i, "");
      if (kind === "pdf") saveBlob(pdf.blob, file + ".pdf");
      else if (kind === "tex") {
        const { latex } = await import("./latex");
        saveBlob(
          new Blob([latex(text, links, pdf.size)], {
            type: "application/x-tex",
          }),
          file + ".tex",
        );
      } else await word(text, file, links, pdf.size);
    } catch (e) {
      onError(e);
    } finally {
      setDownloading(false);
    }
  }
  const pages = pdf?.pages.map((page, i) => (
    <div className="pageFrame" key={i}>
      <img alt={"Resume preview, page " + (i + 1)} src={page.src} />
      {page.anchors.map((a, j) => (
        <a
          key={j}
          href={a.href}
          style={a.style}
          aria-label={a.href}
          title={a.href}
          target="_blank"
          rel="noreferrer"
        />
      ))}
    </div>
  ));
  return (
    <>
      <small className="pageNote" role="status">
        {!text.trim()
          ? "Build from scratch, import or paste your resume to begin."
          : failed
            ? "Preview failed. Check your text and try again."
            : !pdf
              ? "Formatting resume…"
              : pdf.count === 1
                ? "Fits one A4 page"
                : pdf.count +
                  " pages. Shorten the least relevant details to fit one page. All text will be exported."}
      </small>
      {!compare && !links && text.trim() && (
        <button className="primary" onClick={ask}>
          Review links before downloading
        </button>
      )}
      {!compare && links && (
        <div className="tools">
          <button
            className="primary"
            disabled={!pdf || downloading}
            onClick={() => download("pdf")}
          >
            <Download />
            Download PDF
          </button>
          <button
            className="secondary"
            disabled={!pdf || downloading}
            onClick={() => download("docx")}
          >
            <Download />
            DOCX
          </button>
          <button
            className="secondary"
            title="Download editable LaTeX source for Overleaf"
            disabled={!pdf || downloading}
            onClick={() => download("tex")}
          >
            <Download />
            LaTeX (.tex)
          </button>
        </div>
      )}
      {pdf && (
        <button className="link" onClick={() => expand(true)}>
          <Maximize2 />
          Enlarge preview
        </button>
      )}
      {expanded && (
        <dialog
          className="zoomResume"
          aria-label="Full size resume"
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onClose={() => expand(false)}
        >
          <div className="zoomBar">
            <strong>Resume preview</strong>
            <button className="secondary" onClick={() => expand(false)}>
              <X />
              Close preview
            </button>
          </div>
          <div className="zoomPages">{pages}</div>
        </dialog>
      )}
      {pages}
      {pdf && pdf.count > 3 && (
        <small>Preview shows the first three pages.</small>
      )}
    </>
  );
}
