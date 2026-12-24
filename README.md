# ACM TIP Platform

A standalone React / TypeScript prototype for running short Python workshops. Start in demo mode. No cloud account, paid API or sign-in is required to try it.

## Run locally

Use Node 22.12 or a newer supported release. From this folder run

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The default demo saves sample data in this browser’s IndexedDB. Use **Demo** in the header to switch roles, try an uninvited address, or reset sample records. Use fictional data only. The demo is editable by its user and has no genuine authentication. Reset creates fresh sample records. Clear the origin’s site data to remove all drafts as well.

1. Maya starts on Stacks step 3. Replace pass with `stack.append(item)`. Run the example and submit. Then return `stack.pop()`, return `stack[-1]` and choose 4 on the final quiz.
2. Open Homework. Choose a LeetCode problem and attach a sample image. Enter the reasoning and both complexities. Submit. Replacing the file keeps earlier versions.
3. Switch to Avery to mark attendance in person, review the submission, request a revision or approve it. Avery sees ten assigned participants.
4. Switch to Bopin for the whole cohort, member requests, roles, tracking, thresholds, drafts and release scheduling. Invitations accept comma-separated addresses or one per line. Demo invitations send no messages.
5. Switch to Sana to inspect an alumni archive. Each completed lesson uses the participant’s pinned version.

Source changes belong in this repository. Read AGENTS.md first. Use `npm test`, `npm run typecheck` and `npm run build`. The output is dist/. Hosting must serve static files from the domain root with WebAssembly enabled. The Python assets are generated during Vite startup. See the third-party license files in the installed npm packages, including Pyodide and Inter.

## Optional connected pilot

This is a separate integration path. The default build is a demo. Only use the connected pilot with test accounts until the following setup and checks pass.

1. Create a dedicated Supabase project. Run supabase/setup.sql in its SQL editor. This creates a service-only program state row, rate-limit and mail receipts, and a private screenshot bucket. Direct client grants are revoked. The Edge Function loads the program, validates one action, uses a revision check to prevent silent concurrent overwrites and returns a filtered view. Screenshots are stored outside the state and read through short-lived signed URLs.
2. Enable only Google in Supabase Auth. Set up a Google Web OAuth client with the callback shown by Supabase. Put its client ID and secret in the Supabase provider settings. Set the frontend origin as the allowed site and redirect URL. For Google testing mode add the pilot accounts. The handler checks verified Gmail or a Google-hosted Workspace identity. Confirm the chosen project exposes the expected Google claims before onboarding.
3. Copy .env.example to .env.local and fill both public values. Never put privileged keys into Vite variables. Rebuild the frontend after changing these values. Add server-only secrets using Supabase's secret manager. Set DIRECTOR_EMAIL to the first director's Google email, SITE_URL to the exact app origin without a trailing slash, and E2B_API_KEY for connected Python checks. Optional email uses RESEND_API_KEY and MAIL_FROM with a verified sending domain. A random CRON_SECRET is needed only for reminders.
4. Use the Supabase CLI from this directory to run `supabase link --project-ref YOUR_REF` and `supabase functions deploy tip`. The function verifies tokens with auth.getUser and performs its own authorization. Supabase supplies the server URL and service key. Check the function locally with `deno check --no-config --node-modules-dir=none supabase/functions/tip/index.ts`.
5. Sign in as the configured director first. New connected programs start empty. Create a week, add one reading, one Python check or quiz and a LeetCode URL. Fill all dates in Dallas time. Only a director can publish. Invite a test participant and a future officer. After their first sign-in promote the officer and assign their group. Try an unmatched email before and after director approval.
6. If using email, configure a private hourly scheduler to POST to the deployed tip endpoint with the x-tip-cron header set from a secret store. Do not put that credential in source. Opted-in participants with outstanding work get one reminder in the last 24 hours. The browser demo saves a preference only. No scheduler is installed automatically.

## Pilot limits

- Local Python uses a disposable worker with a timeout. Only run trusted practice material in the demo. Connected Run and Submit use a separate E2B sandbox with networking disabled and no application secrets. The backend recomputes checks. The runner is intended for short formative activities, not high-stakes grading. Connected executions can incur charges.
- Program data is stored in one JSONB row with optimistic concurrency for this prototype. An overlapping write can require a retry. Review concurrency, read costs, provider quotas, cleanup of old run receipts, private file retention and backups before using live student records.
- A lesson version and its release settings are pinned on first start. After an edit, students already in progress stay on their copy. New terms copy released weeks into drafts, archive participants and keep staff. Give returning alumni a new active role to re-enroll.
- Pre-work gates the homework form. Released workshop links remain independently accessible. The tracker counts approved problems, including overdue approvals, and excludes excused and unmarked sessions. Local draft text and images remain in this browser until submitted or cleared.
