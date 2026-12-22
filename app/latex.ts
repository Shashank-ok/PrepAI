import { blue, leftWidth, structure, styled, type Entry } from "./resume";

// User content is always data, including inside hyperlink destinations.
const escapes: Record<string, string> = {
  "\\": "\\textbackslash{}",
  "~": "\\textasciitilde{}",
  "^": "\\textasciicircum{}",
  "<": "\\textless{}",
  ">": "\\textgreater{}",
  "|": "\\textbar{}",
  "₹": "\\ensuremath{\\mathrm{Rs.}}",
  "•": "\\textbullet{}",
  "·": "\\textperiodcentered{}",
  "’": "'",
  "‘": "\u0060",
  "“": "\u0060\u0060",
  "”": "''",
  "–": "--",
  "—": "---",
};
const escape = (value: string) =>
  value
    .replace(/[\x00-\x1F\x7F]/g, " ")
    .replace(/[\\{}$&#_%~^<>|₹•·‘’“”–—]/g, (c) => escapes[c] ?? "\\" + c);
const link = (url: string, title: string) =>
  "\\href{" +
  escape(url.replace(/[{}^~]/g, (c) => "%" + c.charCodeAt(0).toString(16))) +
  "}{" +
  title +
  "}";
const icons: Record<string, string> = {
  GitHub: "github",
  LinkedIn: "linkedin",
  mail: "envelope",
  phone: "phone",
  location: "map-marker-alt",
};
const tex = String.raw;

export function latex(text: string, links: string[], size: number) {
  const cv = structure(text, links);
  const gap = size - 8;
  const contacts = cv.contacts
    .map((c) => {
      const value = tex`\faIcon{${icons[c.icon] || "code"}}\,${escape(c.text)}`;
      return c.href ? link(c.href, value) : value;
    })
    .join("\\quad\\allowbreak\n");
  function block(e: Entry) {
    const t = styled(e)
      .map((f) => {
        let value = escape(f.text);
        if (f.bold) value = tex`\textbf{${value}}`;
        if (f.href) return link(f.href, value);
        return f.accent ? tex`\textcolor{accent}{${value}}` : value;
      })
      .join("");
    switch (e.kind) {
      case "heading":
        return tex`\cvsection{${t}}`;
      case "divider":
        return tex`\noindent\textcolor{black!35}{\hbox to \linewidth{\leaders\hbox{--\kern2pt}\hfill}}\par`;
      case "skill":
      case "bullet":
        return tex`\cvbullet{${t}}`;
      case "meta":
        return tex`{\small\faIcon{calendar-alt}\enspace ${t}\par}`;
      case "item":
        return tex`{\large ${t}\par}`;
      case "project":
      case "org":
        return tex`{\fontsize{${size + 1}}{${size + 3}}\selectfont ${t}\par}`;
      default:
        return t + "\\par";
    }
  }
  const col = (entries: Entry[]) => entries.map(block).join("\n");
  return tex`% PrepAI resume. Compile in Overleaf with pdfLaTeX or XeLaTeX.
% Layout inspired by JayDeep's CV, Roshan Pandey, CC BY 4.0
% https://www.overleaf.com/articles/jaydeeps-cv/vdkxtzrbbyzn
\documentclass[10pt,a4paper]{article}
\usepackage[hmargin=12.7mm,vmargin=10mm]{geometry}
\usepackage[T1]{fontenc}
\usepackage{helvet,paracol,xcolor,fontawesome5}
\usepackage{hyperref}
\renewcommand{\familydefault}{\sfdefault}
\definecolor{accent}{HTML}{${blue}}
\hypersetup{colorlinks=true,urlcolor=accent}
\pagestyle{empty}
\setlength{\parindent}{0pt}
\setlength{\columnsep}{22pt}
\columnratio{${(leftWidth(cv) / 501).toFixed(3)}}
\newcommand{\cvsection}[1]{\par\addvspace{${gap * 4}pt}{\color{black}\fontsize{${size + 5}}{${size + 7}}\selectfont\bfseries #1\par\nobreak\vspace{1pt}\hrule height 1.7pt}\nobreak\vspace{2pt}}
\newcommand{\cvbullet}[1]{\par\hangindent=10pt\hangafter=1\makebox[10pt][l]{\textbullet}#1\par}
\begin{document}
\raggedright\color{black!88}
\fontsize{${size}}{${size * 1.22}}\selectfont
\setlength{\parskip}{${gap}pt}
{\fontsize{24}{27}\selectfont\bfseries ${escape(cv.name)}\par}
${cv.title ? tex`{\large\bfseries\color{accent}${escape(cv.title)}\par}` : ""}
{\small ${contacts}\par}
${col(cv.intro)}
${
  cv.left.length && cv.right.length
    ? tex`\begin{paracol}{2}
${col(cv.left)}
\switchcolumn
${col(cv.right)}
\end{paracol}`
    : col([...cv.left, ...cv.right])
}
\end{document}
`;
}
