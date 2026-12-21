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

1. Create a Supabase Free project. Run supabase.sql in its SQL editor and confirm that row-level security allows each authenticated user to read and write only their own workspace. The hosted version uses Supabase Auth. Set the Auth site URL to the deployed origin. For Google login configure OAuth credentials and set NEXT_PUBLIC_GOOGLE_AUTH=true before building. Verify confirmation email delivery before inviting users.
2. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (Supabase publishable key) in the environment before building. No service role key is needed. Never commit keys. Use a separate project for tests. Never expose the SQLite development mode as a public server.
3. Use the free web service blueprint in render.yaml from a connected Git repository. Select only the free instance. No paid worker, database or AI API is required. Check build logs, guest expiry, sign-in callbacks and account isolation on staging. Free services can sleep or pause when idle. Review current limits before launch.
4. Confirm employer feed permissions and job platform URLs. Test quota exhaustion and review privacy, retention, file safety, rate limiting and backups before accepting real users.

## What runs where

- PDF.js extracts PDF text in the browser. DOCX import reads only the document XML. Scanned images need pasted text. Files are represented by extracted text rather than original binary attachments. A 5 MB file and 20-page PDF limit apply.
- The current score uses a curated vocabulary, aliases, requirement weights, experience statements and text checks. It is an estimate. Unsupported technologies, ambiguous education, dates, negated requirements and complex layouts need human review. The builder offers editable templates, reorders bullets and surfaces existing relevant skills. PDF uses the browser print dialog.
- Local AI review uses an already installed browser LanguageModel when available. On localhost only, users can consent to fallback to an existing local Ollama service with qwen2.5:3b. If neither exists, rule-based reports remain available. No automatic model downloads or hosted inference calls. The app does not use paid OpenAI or Gemini APIs.
- Guest scans expire after 30 minutes without a workspace request or two hours total. A valid sign-in transfers the active scan. Guest reports use ephemeral storage and may be lost on a service restart. The server checks expiry on access and schedules record cleanup every minute. The guest limit applies per session. The pilot stores one JSON workspace per account with a 4 million character request limit. Concurrent edits from different tabs can overwrite each other.
- Live employer search queries CommerceIQ and Hevo where their public boards respond. Platform links open searches externally. Filter availability varies. The app does not submit applications or read mail. Reminders are visible in the dashboard in the browser's local timezone.
