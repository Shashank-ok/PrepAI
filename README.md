# PrepAI

A free-tier pilot for technical job seekers in India. Use Node 24 or 26 with npm.

## Run locally

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Choose View sample report to explore without spending a guest scan. The local version uses SQLite in .data and email/password accounts. Use synthetic resumes while evaluating. No external credentials are required for the local version.

## Verify

```sh
npm test
npm run build
npm start -- --hostname 127.0.0.1 --port 3210
```

In another terminal run `npx playwright test` with Chrome installed. Set TEST_URL for a different local port. The test creates a disposable account in the test database. Do not run against a live project.

## Free cloud configuration

1. Create a Supabase Free project. Run supabase.sql in its SQL editor and confirm that row-level security allows each authenticated user to read and write only their own workspace. Hosted login uses a deterministic, non-deliverable alias derived from the email address. Anyone can claim an unused login name. Never rely on it for identity verification or recovery. No password reset mail is available.
   Generate a random 32-byte secret encoded as hex and set PREPAI_REGISTRATION_KEY on the Render server. In a temporary deployment copy of supabase/functions/register/index.js replace REPLACE_WITH_SERVER_KEY_SHA256 with the lowercase SHA-256 hex digest of the secret's UTF-8 text. Deploy as register with gateway JWT verification disabled. The function checks the server credential and uses the built-in Supabase admin key only inside the function. Never put either secret into client code.
2. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (Supabase publishable key) in the environment before building. No service role key is needed. Never commit keys. Use a separate project for tests. Never expose the SQLite development mode as a public server.
3. Use the free web service blueprint in render.yaml from a connected Git repository. Select only the free instance. No paid worker, database or AI API is required. Check build logs, guest expiry, sign-in callbacks and account isolation on staging. Free services can sleep or pause when idle. Review current limits before launch.
4. Confirm employer feed permissions and job platform URLs. Test quota exhaustion and review privacy, retention, file safety, rate limiting and backups before accepting real users.

## What runs where

- PDF.js extracts PDF text in the browser. DOCX import reads only the document XML. Scanned images need pasted text. Files are represented by extracted text rather than original binary attachments. A 5 MB file and 20-page PDF limit apply.
- The current score uses a curated vocabulary, aliases, requirement weights, experience statements and text checks. It is an estimate. Unsupported technologies, ambiguous education, dates, negated requirements and complex layouts need human review.
- The builder generates PDF, DOCX and editable LaTeX in the browser. The enlarged preview shows the direct PDF with clickable links. To edit in Overleaf, upload the downloaded .tex as the main document. Word and LaTeX pagination can differ. The layout takes inspiration from [JayDeep’s CV by Roshan Pandey](https://www.overleaf.com/articles/jaydeeps-cv/vdkxtzrbbyzn) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) with responsive column widths, blue accents and a standalone article template. Contact icons use [Font Awesome Free](https://fontawesome.com/license/free) by Fonticons, Inc. under CC BY 4.0.
- Put each role, employer and date range on separate lines, with a blank line between roles. Start achievements with a dash. Use a vertical bar to separate a date range from a location or a project from its URL. Group skills by category, for example `Languages: Java, Python`. Review profile links before downloading.
- Optional hosted review uses Supabase GTE-small embeddings to rank English resume excerpts against up to three requirements. Suggestions use templates. The numerical score remains rule-based. Set a separate random 32-byte hex PREPAI_REVIEW_KEY in Render and deploy supabase/functions/evidence/index.js as evidence using the same server credential procedure as register, replacing REPLACE_WITH_AI_KEY_SHA256 with the digest of the review key. No paid inference provider is required. Browser LanguageModel remains optional. Localhost can use Ollama with consent.
- Guest scans expire after 30 minutes without a workspace request or two hours total. A valid sign-in transfers the active scan. Guest reports use ephemeral storage and may be lost on a service restart. The server checks expiry on access and schedules record cleanup every minute. The guest limit applies per session. The pilot stores one JSON workspace per account with a 4 million character request limit. Concurrent edits from different tabs can overwrite each other.
- Employer search uses public Greenhouse and Lever listings. Guests can rank jobs after a scan. Sign-in is required for tracking. Alert imports are private to the tab until saved or scanned. The app does not submit applications or read mail.
- Optional indexed discovery requires SERPAPI_KEY on a free plan. Generate PREPAI_JOB_CACHE_KEY as a separate 32-byte random hex value for the server and substitute its SHA-256 hex digest in a deployment copy of job-cache.sql before running it once on Supabase. The first eligible search each UTC day requests seven site searches and one Google Jobs query across all users. Seven daily batches are retained. All users share the same rotating India searches. Boards can be absent when no valid listing links surface. The provider receives no resume or user-entered search string. The browser ranks the full set of matching results before pagination.
