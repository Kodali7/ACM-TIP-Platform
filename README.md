# ACM TIP Platform

ACM’s Technical Interview Prep app for Python pre-work, LeetCode homework, attendance, and officer feedback.

## Run locally

Install Node.js 22.12+ and npm. From the project folder, run

```sh
npm ci
npm run dev
```

Open the URL Vite prints, usually [http://localhost:5173](http://localhost:5173). Press **Ctrl+C** to stop. On later runs, just use `npm run dev` unless dependencies changed.

The demo needs no credentials or Python installation. Use **Demo** to switch roles or reset sample records. Data stays in your browser, so use sample data only.

## Check and build

| Command | Purpose |
| --- | --- |
| `npm test` | Run workflow tests |
| `npm run typecheck` | Check TypeScript |
| `npm run build` | Build the site in `dist/` |

See [Supabase setup](supabase/README.md) for Google sign-in, shared data, and email. Read [AGENTS.md](AGENTS.md) before contributing.
