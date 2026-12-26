# Connected pilot

The [local demo](../README.md) works without cloud services. Use test accounts until you verify permissions, Python execution, and file access.

## Configure the backend

1. Create a dedicated Supabase project. Run [setup.sql](setup.sql) in its SQL editor to create the program state, usage records, and private attachment bucket. Existing pilots should rerun this script to enable PDFs and the 12 MB limit, then redeploy the function. The script keeps existing program data.
2. Enable only Google in Supabase Auth. Create a Google web OAuth client with the callback URL Supabase provides. Put the client ID and secret in the Supabase provider settings. Allow the app origin as the site and redirect URL. Add pilot accounts if Google is in testing mode.
3. Copy [.env.example](../.env.example) to `.env.local` at the repository root. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Restart Vite or rebuild after changes. Leave both unset to return to demo mode.
4. Set the following **server-only** values in Supabase's Edge Function secrets. Never put them in Vite variables or commit them.

| Secret | Value |
| --- | --- |
| `DIRECTOR_EMAIL` | Google email of the first director |
| `SITE_URL` | Exact app origin without a trailing slash |
| `E2B_API_KEY` | Key for connected Python runs and submissions, which can incur charges |
| `RESEND_API_KEY`, `MAIL_FROM` | Optional email key and verified sender for invitations and reminders |
| `CRON_SECRET` | Random secret for optional scheduled reminders |

## Deploy and verify

From the repository root, use Deno and the authenticated Supabase CLI. Replace `YOUR_REF` with the project reference.

```sh
deno check --no-config --node-modules-dir=none supabase/functions/tip/index.ts
supabase link --project-ref YOUR_REF
supabase functions deploy tip
```

Run `pnpm dev` locally. For static hosting, serve the contents of `dist/` from the domain root with WebAssembly enabled. Vite copies the Python runtime during startup and builds.

Sign in with the configured director account first. The program starts empty. Publish a week with at least one pre-work step, a LeetCode problem, and all dates in Dallas time. Invite two Google accounts, promote one to officer, and assign the participant to that officer. Verify an unmatched address requires director approval. Test a Python activity, private image and PDF uploads, and grading and attendance across officer groups.

The function verifies the session with `auth.getUser` and checks for a verified Gmail or Google Workspace identity. Confirm your provider returns the required claims. The demo uses a browser worker for trusted exercises. Connected Python checks use an isolated E2B sandbox.

## Optional reminders

Enable Cron, pg_net and Vault. In Vault, store the deployed function URL ending in `/functions/v1/tip` as `tip_function_url` and the same value as `CRON_SECRET` as `tip_cron_secret`. Configure the Resend secrets above. Run [reminders.sql](reminders.sql) once and remove any older hourly job.

Cron checks each minute and invokes the function in the minute exactly 24 hours before a deadline. Homework must already be open. Only opted-in active participants missing a first submission on at least one problem qualify. A requested revision counts as submitted. The mail ledger deduplicates by participant, week and deadline. A missed minute has no late catch-up. Check Cron history and provider delivery logs with test accounts before launch.

## Before using real participant data

The prototype stores program data in one JSONB row. Unrelated writes retry automatically. Conflicts on the same record can require refreshing and retrying. Visible clients refresh every 30 seconds. Browser drafts stay on the device until submitted. Test simultaneous saves, role restrictions, rate limits, and private download access. Review provider costs, old usage records, retention, and backups for both the database and uploaded files. Clear browser site data to remove local drafts.
