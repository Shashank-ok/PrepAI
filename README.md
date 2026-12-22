<p align="center">
  <img src="app/icon.svg" width="64" height="64" alt="">
</p>

<h1 align="center">PrepAI</h1>

<p align="center">
  Compare your resume with a job description, tailor it to the role and track your applications.
</p>

<p align="center">
  <a href="https://prepai-2524.onrender.com/"><strong>Try PrepAI</strong></a> &nbsp;·&nbsp;
  <a href="#features">Features</a> &nbsp;·&nbsp;
  <a href="#how-matching-works">How matching works</a> &nbsp;·&nbsp;
  <a href="#quickstart">Quickstart</a>
</p>

![PrepAI match report for a backend engineering role, showing a score breakdown, missing skills and suggested edits](docs/screenshots/match-report.png)

**Explore the demo** by selecting **View sample report** on the [live site](https://prepai-2524.onrender.com/). You can also run one guest scan with your own resume. Sign in during the same session to save the report.

## Features

- **Resume analysis** — Upload a PDF or DOCX, or paste plain text. See which skills match the role, where they appear in your resume and which requirements need stronger evidence.
- **Resume builder** — Start from scratch or tailor an existing resume. Compare versions, review profile links and export a two-column A4 resume as PDF, Word or editable LaTeX.
- **Job discovery** — Find technical roles in India, rank openings against your resume and filter by location or source. Open the original listing to apply.
- **Application tracker** — Move jobs from Saved through Applied, Interview, Offer or Rejected. Keep the resume version, salary, notes and follow-up reminders with each application.

<details>
<summary><strong>View screenshots and a sample resume</strong></summary>

### Resume analyser

![Resume upload and job description inputs](docs/screenshots/analyser.png)

### Application tracker

![Five-stage application board with example roles](docs/screenshots/job-tracker.png)

### Sample resume

<p align="center">
  <img src="docs/screenshots/resume-export.png" width="520" alt="One-page software engineering resume with linked profiles, experience, skills and projects">
</p>

</details>

## How matching works

PrepAI checks the job description against a vocabulary of technical and communication skills. It recognises aliases such as `Postgres` and `PostgreSQL` and gives twice the weight to skills explicitly marked as required. Repeating a keyword adds no extra credit.

The score combines six categories and adjusts their weights by career stage. For example, projects and internships carry 30% of the base weight for freshers and 10% for senior candidates. The report shows the weights used for each scan.

**Optional AI review** uses GTE-small embeddings to find resume passages that support specific job requirements. The builder can use those matches to bring relevant achievements to the top of each role. The numerical score comes from the [matching rules](app/engine.ts) and estimates alignment with the job description.

**Job ranking** runs in the browser. PrepAI combines employer listings from Greenhouse and Lever with optional indexed results from LinkedIn, Naukri, Indeed, Wellfound, Instahyre, Internshala and Cutshort. Coverage varies by source. Listings with too little detail for a score are ranked by shared terms.

## Quickstart

Install Node.js 24 or 26 and npm, then run the following commands.

```sh
git clone https://github.com/Shashank-ok/PrepAI.git
cd PrepAI
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Local development uses SQLite in `.data/` and works without cloud credentials.

### Development

PrepAI uses **Next.js, React and TypeScript**. The hosted app runs on Render with Supabase Auth, Postgres and Edge Functions. The browser handles [document imports](app/files.ts), [PDF and Word generation](app/exportResume.ts) and [LaTeX export](app/latex.ts).

| Command | Purpose |
| --- | --- |
| `npm test` | Run the matching, resume and job listing tests |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |

<details>
<summary>Run the browser tests</summary>

With Google Chrome installed, build the app and start an isolated local server.

```sh
npm run build
npm start -- --hostname 127.0.0.1 --port 3210
```

Run `npx playwright test` in a second terminal. The tests create a disposable account and exercise scanning, resume exports, job search and application tracking.

</details>

## Credits

The resume layout adapts ideas from [JayDeep’s CV by Roshan Pandey](https://www.overleaf.com/articles/jaydeeps-cv/vdkxtzrbbyzn) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Contact icons come from [Font Awesome Free](https://fontawesome.com/license/free) by Fonticons, Inc. under the same licence.
