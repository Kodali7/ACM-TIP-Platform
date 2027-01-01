# ACM TIP Platform

ACM’s Technical Interview Prep app for Python pre-work, LeetCode homework, attendance, and officer feedback.

## Run locally

Use Node.js 22.13+ and pnpm 11. From the project folder, run

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL Vite prints, usually [http://localhost:5173](http://localhost:5173). Press **Ctrl+C** to stop. On later runs, just use `pnpm dev` unless dependencies changed.

The demo needs no credentials or Python installation. Use **Demo** to switch roles or reset sample records. Data stays in your browser, so use sample data only.

## Check and build

| Command | Purpose |
| --- | --- |
| `pnpm test` | Run workflow tests |
| `pnpm typecheck` | Check TypeScript |
| `pnpm build` | Build the site in `dist/` |

See [Supabase setup](supabase/README.md) for Google sign-in, shared data, and email. Read [AGENTS.md](AGENTS.md) before contributing.

For optional Python practice, open **Milestones**. See [MILESTONES.md](MILESTONES.md) to import, create and publish projects.
