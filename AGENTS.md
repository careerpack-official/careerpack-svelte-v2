# CareerPack agent guide

This checkout serves CV editing, applications and career planning. Despite the
repository name, the default branch uses Next.js App Router and Convex. Check
[the workspace scripts](package.json) before assuming a framework or running a task.

## Start locally

1. Read [the contribution guide](CONTRIBUTING.md) and [development notes](docs/development.md).
   Use Node 20+ and pnpm 10.24.0. Run `pnpm install --frozen-lockfile` at the root.
2. Use the root and [frontend environment example](frontend/.env.example) with a
   disposable development backend. Keep local files and applicant data out of Git.
3. Run `pnpm frontend:dev` for frontend work. The full `pnpm dev` first pushes
   Convex functions. Confirm a development target before using that command.

## Trace a change

Start with [routes](frontend/app) and the corresponding [feature slice](frontend/slices).
Keep static assets in [public](frontend/public). Follow the query or mutation into
[Convex](convex) and check [schema](convex/schema.ts) and [auth](docs/auth.md).
Use synthetic CVs. Check the [architecture](docs/architecture.md) and preserve
the detailed conventions in [CLAUDE.md](CLAUDE.md).

## Review

Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:coverage` and `pnpm build`.
Keep the hooks enabled. Record the revision, commands, failures and any skipped
checks. Include before and after screenshots for visible changes and test access
with separate fixture users when changing ownership rules.

Submit a scoped PR to `careerpack-official` for review. A release requires separate
approval. Do not merge, run production smoke scripts, deploy Convex, use real
résumés or change cloud settings as part of local verification.
