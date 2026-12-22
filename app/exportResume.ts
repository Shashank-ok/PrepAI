import {
  blue,
  styled,
  leftWidth,
  structure,
  type Contact,
  type Entry,
} from "./resume";
import { faGithub } from "@fortawesome/free-brands-svg-icons/faGithub";
import { faLinkedin } from "@fortawesome/free-brands-svg-icons/faLinkedin";
import { faEnvelope } from "@fortawesome/free-solid-svg-icons/faEnvelope";
import { faPhone } from "@fortawesome/free-solid-svg-icons/faPhone";
import { faLocationDot } from "@fortawesome/free-solid-svg-icons/faLocationDot";
import { faCalendarDays } from "@fortawesome/free-solid-svg-icons/faCalendarDays";
import { faCode } from "@fortawesome/free-solid-svg-icons/faCode";
// Font Awesome Free by Fonticons, Inc. Icons licensed CC BY 4.0 https://fontawesome.com/license/free
const icons = {
  date: faCalendarDays,
  GitHub: faGithub,
  LinkedIn: faLinkedin,
  mail: faEnvelope,
  phone: faPhone,
  location: faLocationDot,
};
function icon(key: string) {
  const [w, h, , , path] = (icons[key] || faCode).icon;
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
    w +
    " " +
    h +
    '" width="' +
    w +
    '" height="' +
    h +
    '"><path fill="#151515" d="' +
    path +
    '"/></svg>'
  );
}
export function saveBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
const sizes = [11.5, 11, 10.5, 10, 9.5, 9];
function pointSize(kind: Entry["kind"], size: number) {
  switch (kind) {
    case "heading":
      return size + 5;
    case "item":
      return size + 2;
    case "org":
    case "project":
      return size + 1;
    case "meta":
      return size - 0.5;
    default:
      return size;
  }
}
function pdfDefinition(cv: ReturnType<typeof structure>, size: number) {
  const gap = size - 8;
  const line = (x: Entry, width: number): any => {
    const { kind } = x;
    const fontSize = pointSize(kind, size);
    if (kind === "divider")
      return {
        canvas: [
          {
            type: "line",
            x1: 0,
            y1: 1,
            x2: width,
            y2: 1,
            dash: { length: 2, space: 3 },
            lineWidth: 0.65,
            lineColor: "#ADBAC6",
          },
        ],
        margin: [0, gap, 0, gap],
      };
    if (kind === "heading")
      return {
        stack: [
          { text: x.text, bold: true, fontSize, color: "#101010" },
          {
            canvas: [
              { type: "line", x1: 0, y1: 2, x2: width, y2: 2, lineWidth: 2.1 },
            ],
          },
        ],
        unbreakable: true,
        margin: [0, gap * 4, 0, gap + 3],
      };
    const text = styled(x).map((f) => ({
      text: f.text,
      bold: f.bold,
      link: f.href,
      color: f.accent ? "#" + blue : undefined,
      decoration: f.href ? "underline" : undefined,
    }));
    const content = { text, fontSize };
    const margin = [0, kind === "item" || kind === "project" ? gap : 0, 0, gap];
    if (kind === "bullet" || kind === "skill")
      return {
        columns: [
          { width: 10, text: "•", fontSize: size },
          { width: "*", ...content },
        ],
        margin,
      };
    if (kind === "meta") {
      const [date, ...places] = x.text.split(/\s*\|\s*/);
      const calendar = {
        svg: icon("date"),
        width: size - 1,
        margin: [0, 1, 0, 0],
      };
      const place = places.join(" · ");
      const available = width - (date.length * size * 0.5 + 24);
      if (place && available > place.length * size * 0.48 + 10)
        return {
          columns: [
            calendar,
            {
              text: date,
              width: width - available - size + 1,
              fontSize,
              margin: [4, 0, 0, 0],
            },
            { svg: icon("location"), width: size - 2, margin: [0, 1, 0, 0] },
            { text: place, width: "*", fontSize, margin: [4, 0, 0, 0] },
          ],
          margin,
        };
      return {
        columns: [calendar, { ...content, width: "*", margin: [4, 0, 0, 0] }],
        margin,
      };
    }
    return { ...content, margin };
  };
  function column(entries: Entry[], width: number) {
    const stack: any[] = [];
    let group: any[] = [];
    for (const e of entries) {
      group.push(line(e, width));
      // Keep a heading and its first line together at page boundaries.
      if (!["heading", "divider"].includes(e.kind)) {
        stack.push(
          group.length > 1 ? { stack: group, unbreakable: true } : group[0],
        );
        group = [];
      }
    }
    return { width, columnGap: 0, stack: [...stack, ...group] };
  }
  const rows: any[] = [];
  let used = 0;
  const ctx = document.createElement("canvas").getContext("2d")!;
  const contactSize = Math.min(9.5, size - 0.5);
  ctx.font = contactSize + "px Arial";
  for (const c of cv.contacts) {
    const width = Math.min(
      523,
      Math.ceil(ctx.measureText(c.text).width * 1.07) + 21,
    );
    if (!rows.length || used + width > 523) {
      rows.push({ columns: [], margin: [0, 3, 0, 1] });
      used = 0;
    }
    rows.at(-1).columns.push({
      width,
      columns: [
        {
          svg: icon(c.icon),
          width: size - 1,
          height: size - 1,
          margin: [0, 1, 0, 0],
          link: c.href,
        },
        {
          width: "*",
          text: c.text,
          link: c.href,
          color: c.href?.startsWith("https:") ? "#" + blue : "#161616",
          fontSize: contactSize,
          margin: [4, 0, 3, 0],
        },
      ],
    });
    used += width;
  }
  const two = cv.left.length && cv.right.length;
  const left = leftWidth(cv);
  return {
    pageSize: "A4",
    pageMargins: [36, 28, 36, 28],
    defaultStyle: {
      fontSize: size,
      lineHeight: size >= 10.5 ? 1.09 : 1.01,
      color: "#202020",
    },
    content: [
      { text: cv.name, bold: true, fontSize: 24 },
      ...(cv.title
        ? [
            {
              text: cv.title,
              color: "#" + blue,
              bold: true,
              fontSize: 12,
              margin: [0, 1, 0, 2],
            },
          ]
        : []),
      ...rows,
      ...cv.intro.map((e) => line(e, 523)),
      two
        ? {
            columns: [column(cv.left, left), column(cv.right, 501 - left)],
            columnGap: 22,
          }
        : column([...cv.left, ...cv.right], 523),
    ],
  };
}
export async function generatePDF(
  text: string,
  links?: string[],
  cancelled = () => false,
) {
  const [{ default: pdf }, { default: fonts }, reader] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
    import("pdfjs-dist"),
  ]);
  reader.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  pdf.addVirtualFileSystem(fonts);
  const cv = structure(text, links);
  for (const size of sizes) {
    if (cancelled()) return;
    const blob: Blob = await pdf.createPdf(pdfDefinition(cv, size)).getBlob();
    const task = reader.getDocument({ data: await blob.arrayBuffer() });
    try {
      const doc = await task.promise;
      if (doc.numPages > 1 && size !== sizes.at(-1)) continue;
      const pages = [];
      for (let i = 1; i <= Math.min(3, doc.numPages); i++) {
        if (cancelled()) return;
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvas, viewport }).promise;
        const anchors = (await page.getAnnotations())
          .filter((x) =>
            /^(https:\/\/|mailto:|tel:)/i.test(x.url || x.unsafeUrl || ""),
          )
          .map((x) => {
            const [a, b] = viewport.convertToViewportPoint(
              x.rect[0],
              x.rect[1],
            );
            const [c, d] = viewport.convertToViewportPoint(
              x.rect[2],
              x.rect[3],
            );
            return {
              href: x.url || x.unsafeUrl,
              style: {
                left: (100 * Math.min(a, c)) / viewport.width + "%",
                top: (100 * Math.min(b, d)) / viewport.height + "%",
                width: (100 * Math.abs(c - a)) / viewport.width + "%",
                height: (100 * Math.abs(d - b)) / viewport.height + "%",
              },
            };
          });
        pages.push({ src: canvas.toDataURL(), anchors });
      }
      return { blob, size, count: doc.numPages, pages };
    } finally {
      await task.destroy();
    }
  }
}
async function png(c: Contact) {
  const img = new Image();
  img.src =
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(icon(c.icon));
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 48;
  canvas.getContext("2d")!.drawImage(img, 0, 0, 48, 48);
  return Uint8Array.from(atob(canvas.toDataURL().split(",")[1]), (s) =>
    s.charCodeAt(0),
  );
}
export async function word(
  text: string,
  name: string,
  links: string[] | undefined,
  pdfSize: number,
) {
  // Arial wraps earlier than the PDF's Roboto. Give compact Word layouts
  // half a point of headroom so the table can start below the header.
  const size = pdfSize <= 10.5 ? Math.max(9, pdfSize - 0.5) : pdfSize;
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    ExternalHyperlink,
    BorderStyle,
    Table,
    TableCell,
    TableRow,
    WidthType,
    TableLayoutType,
    ImageRun,
  } = await import("docx");
  const cv = structure(text, links);
  const run = (
    value: string,
    points: number,
    bold = false,
    href?: string,
    accent = false,
  ) => {
    const r = new TextRun({
      text: value,
      font: "Arial",
      size: points * 2,
      bold,
      color: accent || href?.startsWith("https:") ? blue : "181818",
    });
    return href ? new ExternalHyperlink({ link: href, children: [r] }) : r;
  };
  const header = await Promise.all(
    cv.contacts.map(async (c) => [
      new ImageRun({
        data: await png(c),
        type: "png",
        transformation: { width: 11, height: 11 },
      }),
      run(" " + c.text, Math.min(9, size - 0.5), false, c.href),
      run("    ", size - 1),
    ]),
  );
  const dateIcon = await png({ icon: "date", text: "" });
  const para = (x: Entry) => {
    const kind = x.kind,
      heading = kind === "heading",
      divider = kind === "divider",
      bullet = kind === "bullet" || kind === "skill";
    return new Paragraph({
      spacing: {
        before: heading
          ? (size - 8) * 70
          : kind === "item" || kind === "project"
            ? (size - 8) * 20
            : 0,
        after: heading ? 100 : (size - 8) * 20,
        ...(divider ? { line: 45, lineRule: "exact" as const } : {}),
      },
      keepNext: heading || divider,
      indent: bullet ? { left: 200, hanging: 200 } : undefined,
      tabStops: bullet ? [{ type: "left", position: 200 }] : undefined,
      border: heading
        ? { bottom: { style: BorderStyle.SINGLE, color: "111111", size: 16 } }
        : divider
          ? { bottom: { style: BorderStyle.DASHED, color: "ACBBC9", size: 5 } }
          : undefined,
      children: divider
        ? []
        : [
            ...(bullet ? [run("•\t", size)] : []),
            ...(kind === "meta"
              ? [
                  new ImageRun({
                    data: dateIcon,
                    type: "png",
                    transformation: { width: 11, height: 11 },
                  }),
                  run("  ", size - 1),
                ]
              : []),
            ...styled(x).map((f) =>
              run(f.text, pointSize(kind, size), f.bold, f.href, f.accent),
            ),
          ],
    });
  };
  const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const columns = [cv.left, cv.right].filter((x) => x.length);
  const table =
    columns.length === 2
      ? [
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            columnWidths: [
              leftWidth(cv) * 20 + 220,
              10466 - leftWidth(cv) * 20 - 220,
            ],
            borders: {
              top: none,
              bottom: none,
              left: none,
              right: none,
              insideHorizontal: none,
              insideVertical: none,
            },
            rows: [
              new TableRow({
                children: columns.map(
                  (arr, i) =>
                    new TableCell({
                      margins: { left: i ? 200 : 0, right: i ? 0 : 200 },
                      children: arr.map(para),
                    }),
                ),
              }),
            ],
          }),
        ]
      : columns.flat().map(para);
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 560, bottom: 560, left: 720, right: 720 },
          },
        },
        children: [
          new Paragraph({ children: [run(cv.name, 23, true)] }),
          ...(cv.title
            ? [
                new Paragraph({
                  children: [run(cv.title, 12, true, undefined, true)],
                }),
              ]
            : []),
          ...(header.length
            ? [new Paragraph({ children: header.flat() })]
            : []),
          ...cv.intro.map(para),
          ...table,
        ],
      },
    ],
  });
  saveBlob(await Packer.toBlob(doc), name + ".docx");
}
