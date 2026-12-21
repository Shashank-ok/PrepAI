export type Scan = {
  id: string;
  resume: string;
  jd: string;
  title: string;
  date: string;
  level: number;
  name: string;
  ai?: string;
};
export type Version = {
  id: string;
  root: string;
  name: string;
  text: string;
  date: string;
  classic: boolean;
};
export type Job = {
  id: string;
  title: string;
  company: string;
  url: string;
  stage: string;
  notes: string;
  due: string;
  version: string;
  salary: string;
  archived: boolean;
  date: string;
  jd: string;
  score?: number;
};
export type Data = { scans: Scan[]; versions: Version[]; jobs: Job[] };
export const empty = (): Data => ({ scans: [], versions: [], jobs: [] });
export const stages = ["Saved", "Applied", "Interview", "Offer", "Rejected"];
export const levels = ["Fresher", "Junior", "Mid-level", "Senior"];
export const categories = [
  "Technical skills",
  "Work experience",
  "Projects & internships",
  "Readability",
  "Education",
  "Soft skills",
];
const weights = [
  [35, 5, 30, 15, 10, 5],
  [35, 15, 20, 15, 10, 5],
  [35, 25, 10, 15, 5, 10],
  [30, 35, 10, 10, 5, 10],
];
const soft =
  "Communication|communicate|communicating,Teamwork|team player|collaborate|collaboration|collaborating,Problem solving|problem-solving,Leadership|leading|led,Mentoring|mentored,Time management,Analytical,Adaptability,Presentation,Attention to detail,Ownership";
const tech =
  "Java,JavaScript|JS,TypeScript|TS,HTML|HTML5,CSS|CSS3,React|React.js|ReactJS,Next.js|NextJS,Angular,Vue|Vue.js,Spring Boot|SpringBoot,Spring MVC,JDBC,JVM,REST APIs|RESTful APIs|REST API|RESTful API|RESTful|REST,GraphQL,Microservices|microservice,CI/CD|continuous integration,Node.js|NodeJS,Express|Express.js,PHP,C#,C++,Go|Golang,Rust,Ruby,Linux,Python,Django,Flask,FastAPI,SQL,NoSQL,MongoDB,Redis,MySQL,PostgreSQL|Postgres,Oracle,Relational databases|RDBMS,AWS|Amazon Web Services,GCP|Google Cloud,Azure,Cloud computing|Cloud,Docker,Kubernetes|K8s,Terraform,Jenkins,Git,GitHub,GitLab,DevOps,Agile,Scrum,Kafka,Machine learning|ML,Artificial intelligence|AI,Deep learning,NLP|natural language processing,LLM|LLMs,Data analysis|data analytics,Data structures,Algorithms,System design,Testing|tests,Unit testing|unit tests,JUnit,Selenium,Playwright,Debugging,Automation,Security,Cybersecurity,Networking,Firewalls,Incident response,SIEM,Excel,Power BI|PowerBI,Tableau,Spark,Hadoop,Pandas,NumPy,TensorFlow,PyTorch,ETL,Data pipelines,Figma,UI,UX,Flutter,Android,iOS,Swift,Kotlin,React Native,Embedded systems,MATLAB,AutoCAD,VLSI,Salesforce,SAP,Bash,Shell scripting,TypeScript,Redux,Tailwind CSS|Tailwind,Webpack,Performance tuning,Scalability,Data science,Databases|database,API development";
const escape = (s: string) => s.replace(/[.*+?^$(){}[\]\\]/g, "\\$&");
export const pattern = (names: string[]) =>
  new RegExp(
    "(?<![\\w+#])(?:" +
      names
        .slice()
        .sort((a, b) => b.length - a.length)
        .map(escape)
        .join("|") +
      ")(?![\\w+#])",
    "gi",
  );
const count = (s: string, names: string[]) =>
  s.match(pattern(names))?.length || 0;
const years = (s: string) =>
  Number(
    s.match(/(\d{1,2})(?:\s*(?:-|–|to)\s*\d+)?\+?\s*(?:yrs?|years?)\b/i)?.[1] ||
      0,
  );
export function career(r: string) {
  let n = years(r);
  return n >= 6 || /\b(senior|principal|staff engineer)\b/i.test(r)
    ? 3
    : n >= 3
      ? 2
      : n || (/experience\s*\n.{4,}/i.test(r) && !/intern|fresher/i.test(r))
        ? 1
        : 0;
}
export function role(s: string) {
  return (s.split("\n").find((l) => l.trim()) || "Untitled role")
    .replace(/^(job title|position|role)\s*:\s*/i, "")
    .trim()
    .slice(0, 72);
}
export function analyse(r: string, j: string, level = career(r)) {
  let skills = [...new Set((tech + "," + soft).split(","))]
    .map((group) => {
      let names = group.split("|"),
        priority = j
          .split(/[;\n.]/)
          .some(
            (l) =>
              count(l, names) &&
              /\b(required|must|essential|mandatory)\b/i.test(l),
          )
          ? 2
          : 1;
      return {
        name: names[0],
        names,
        priority,
        soft: soft.split(",").includes(group),
        jd: count(j, names),
        cv: count(r, names),
        evidence: r.split("\n").find((l) => count(l, names)),
      };
    })
    .filter((x) => x.jd)
    .sort((a, b) => b.priority - a.priority || b.jd - a.jd);
  const hard = skills.filter((s) => !s.soft),
    people = skills.filter((s) => s.soft);
  const ratio = (list: typeof skills) =>
    list.length
      ? list.reduce((t, x) => t + (x.cv ? x.priority : 0), 0) /
        list.reduce((t, x) => t + x.priority, 0)
      : null;
  const checks: [string, boolean][] = [
    ["Email address", /\S+@\S+\.\w+/.test(r)],
    ["Phone number", /(?:\d[ \-()]*){10,}/.test(r)],
    [
      "Experience or projects heading",
      /experience|work history|projects/i.test(r),
    ],
    ["Education heading", /education|qualification/i.test(r)],
    ["Skills heading", /skills|technologies/i.test(r)],
    [
      "Measurable achievements",
      /\d+(?:\.\d+)?\s*(%|users|ms\b|requests|hours|customers|transactions)/i.test(
        r,
      ),
    ],
  ];
  let need = years(j),
    have = years(r),
    degree = /bachelor|b\.?\s?tech|b\.?e\.?\b degree|master|degree|phd/i;
  let parts = [
    ratio(hard),
    need ? Math.min(have / need, 1) : null,
    /project|intern|portfolio/i.test(r)
      ? 1
      : /project|intern|portfolio/i.test(j)
        ? 0
        : null,
    checks.filter((x) => x[1]).length / checks.length,
    degree.test(j) ? Number(degree.test(r)) : null,
    ratio(people),
  ];
  let total = parts.reduce<number>(
    (n, p, i) => n + (p === null ? 0 : weights[level][i]),
    0,
  );
  let breakdown = parts.map((p, i) => ({
    label: categories[i],
    pct: p === null ? null : Math.round(p * 100),
    weight: p === null ? 0 : (weights[level][i] / total) * 100,
  }));
  let score =
    hard.length && j.trim().length >= 40
      ? Math.round(
          breakdown.reduce((n, b) => n + ((b.pct || 0) * b.weight) / 100, 0),
        )
      : null;
  let gaps = skills.filter((s) => !s.cv).map((s) => s.name);
  let tips = [
    need > have
      ? "The role asks for " +
        need +
        " years. " +
        (have
          ? "Your resume states " + have + "."
          : "No explicit duration was found.") +
        " Check your dates and clarify relevant experience."
      : "",
    gaps.length
      ? "If you have used " +
        gaps.slice(0, 3).join(", ") +
        ", describe where and what you achieved."
      : "",
    !checks[5][1]
      ? "Add a verified outcome to a project, such as time saved or users served."
      : "",
    ...checks
      .slice(0, -1)
      .filter((x) => !x[1])
      .map((x) => "Check your " + x[0].toLowerCase() + ". It wasn’t detected."),
    "Lead with the work most relevant to " + role(j) + ".",
  ].filter(Boolean);
  return { skills, score, checks, breakdown, tips, gaps };
}
export function tailor(r: string, j: string) {
  let matched = analyse(r, j).skills.filter((s) => s.cv);
  let blocks = r.trim().split(/\n\s*\n/);
  let rank = (l: string) => matched.filter((s) => count(l, s.names)).length;
  let text = blocks.map((b) => {
    let lines = b.split("\n");
    let bullets = lines
      .filter((l) => /^[-•] /.test(l))
      .sort((a, b) => rank(b) - rank(a));
    return lines
      .map((l) => (/^[-•] /.test(l) ? bullets.shift() : l))
      .join("\n");
  });
  text.splice(
    1,
    0,
    "Target role: " +
      role(j) +
      (matched.length
        ? "\nRelevant skills: " +
          matched
            .map((s) => s.name)
            .slice(0, 8)
            .join(", ")
        : ""),
  );
  return text.join("\n\n");
}
export const sampleResume =
  "Aarav Mehta\nBengaluru, India • aarav@example.com • +91 90000 00000\n\nSummary\nBackend developer with 3 years of experience building reliable web services.\n\nSkills\nJava, Spring Boot, REST APIs, PostgreSQL, Git, Docker\n\nExperience\nSoftware Engineer • Example Labs • 2023 – 2026\n- Improved query latency by 32% with PostgreSQL indexing.\n- Built REST APIs with Java and Spring Boot for 12,000 users.\n- Collaborated with product and design teams.\n\nProjects\nDeveloped a logistics dashboard with automated tests.\n\nEducation\nB.Tech in Computer Science";
export const sampleJD =
  "Backend Software Engineer\nBengaluru • Full-time\n\nBuild and maintain Java microservices and RESTful APIs using Spring Boot. Work with PostgreSQL and Redis. Collaborate with frontend engineers on new features.\n\nRequired: 3 years of experience with Java, Docker and CI/CD.\nPreferred: AWS, Kubernetes, communication skills and a bachelor’s degree.";
