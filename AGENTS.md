# CLAUDE.md

## Commands

```bash
# Root commands (via Turborepo)
bun run dev              # Start API, Vite dev, and Expo dev servers
bun run dev:docs         # Start the fumadocs/Next.js dev server
bun run build            # Production build (both apps)
bun run lint             # Oxlint lint check
bun run format           # Oxfmt format (auto-fix)
bun run check-types      # TypeScript type check
bun run test             # Run tests
bun run generate:openapi # Regenerate OpenAPI spec + docs API pages (run after contract/schema changes)
bun run i18n:extract     # Run LingUI's string extraction
bun run i18n:claude      # Prompt Claude Code to fill in untranslated strings

# Database commands (run from packages/db/)
cd packages/db && bun run db:push       # Push schema changes to SQLite database
cd packages/db && bun run db:generate   # Generate Drizzle migration files
cd packages/db && bun run db:migrate    # Run Drizzle migrations
cd packages/db && bun run db:studio     # Open Drizzle Studio (visual DB browser)
```

**Use Bun, not Node.js** — `bun <file>`, `bun install`, `bun run <script>`, `bunx <pkg>`. Bun auto-loads `.env`. **Never run `bun test` directly** — always use `bun run test` which runs Vitest via Turborepo.

## CRITICAL: Pre-commit checks

Before declaring a task is complete, all four commands MUST pass with zero errors or warnings:

```bash
bun run lint
bun run format:check
bun run check-types
bun run test
```

If the change is user-facing, it also needs an entry in `CHANGELOG.md` — see [Releases](#releases).

## Architecture

**Mediarium** is a self-hosted movie, TV and anime tracking app built as a Turborepo monorepo. It started as a fork of Sofa by Jake Jarvis (MIT); Mediarium itself is AGPL-3.0 (see `NOTICE`). Never use Sofa's name or logo in the app.

The owner is a beginner who writes in Spanish. `README.md` is in English (for reach) with a Spanish copy in `README.es.md`: keep both in step. The CHANGELOG is in Spanish. App strings are written in English and translated (Latin American Spanish, es-419 then es-MX, comes before Spain's Spanish for titles, texts and languages).

```
mediarium/
├── apps/
│   ├── native/        # @mediarium/native — Expo 55 React Native app (Expo Router, UniWind)
│   ├── public-api/    # @mediarium/public-api — Hono microservice on Vercel (version check, telemetry)
│   ├── server/        # @mediarium/server — Hono API server (oRPC, auth, cron, webhooks)
│   └── web/           # @mediarium/web — Vite SPA (TanStack Router, TanStack Query)
├── docs/              # mediarium-docs — Fumadocs (Next.js) documentation site + OpenAPI reference
├── packages/
│   ├── api/           # @mediarium/api — oRPC contract + Zod schemas (shared, JIT)
│   ├── auth/          # @mediarium/auth — Better Auth server config (JIT)
│   ├── config/        # @mediarium/config — Path constants + TMDB URLs from env (JIT)
│   ├── core/          # @mediarium/core — Business logic services (JIT, DB-agnostic)
│   ├── db/            # @mediarium/db — Drizzle schema, client, queries, migrations (JIT)
│   ├── logger/        # @mediarium/logger — Pino-based structured logging (JIT)
│   ├── test/          # @mediarium/test — Vitest setup + in-memory DB test helpers
│   └── tmdb/          # @mediarium/tmdb — TMDB API client + image URL helper (JIT)
├── CHANGELOG.md       # Release notes in Spanish, written by hand (see Releases)
├── .oxlintrc.json
├── .oxfmtrc.json
├── Dockerfile
├── package.json
└── turbo.json
```

All shared packages are JIT (raw TypeScript exports, no build step).

### Apps

- **`@mediarium/server`** — Hono API server. Hosts oRPC procedures, Better Auth, webhook/image/backup routes, and cron jobs. Runs DB migrations on startup. Dev: port 3001. Prod: serves SPA static files too, port 3000.
- **`@mediarium/web`** — Vite SPA with TanStack Router (file-based routing). No SSR, no DB. All data via oRPC. Vite dev server proxies `/api/*` and `/rpc/*` to the API server.
- **`@mediarium/native`** — Expo Router app with 4-tab layout (Home, Explore, Search, Settings). UniWind for styling, `@better-auth/expo` with SecureStore for auth, oRPC client for API calls. Dark-only cinema theme matching web.
- **`@mediarium/public-api`** — Minimal Hono microservice deployed on Vercel. Endpoints: `GET /v1/version` (latest release from GitHub), `POST /v1/telemetry` (forwards instance stats to PostHog), and OAuth device-code proxy for Trakt/Simkl imports (`/v1/import/:provider/device-code`, `/v1/import/:provider/poll`). Dev: port 3002.
- **`mediarium-docs`** — Fumadocs site (Next.js) with landing page, Markdown docs, and auto-generated OpenAPI API reference. Content lives in `docs/content/docs/`. API docs are generated from `docs/openapi.json` via `fumadocs-openapi`.

### Stack

- **Frontend**: Vite 7 SPA, React 19, TanStack Router (file-based), Tailwind CSS v4, shadcn, Jotai
- **Mobile**: Expo 55, Expo Router, UniWind (Tailwind for RN), `@tabler/icons-react-native`
- **API**: Hono on Bun, oRPC (contract-first) with `@orpc/tanstack-query`
- **Database**: SQLite via `bun:sqlite` + Drizzle ORM (WAL mode, sync queries, auto-migrations)
- **Auth**: Better Auth with Drizzle adapter — email/password + optional OIDC/SSO
- **Monorepo**: Turborepo with Bun workspaces
- **Docs**: Fumadocs (Next.js), fumadocs-openapi for API reference
- **Testing**: Vitest (unit tests on Node.js, browser component tests via Playwright)
- **Linting**: Oxlint + Oxfmt (2-space indent, organized imports, Tailwind class sorting)
- **External API**: TMDB (The Movie Database)
- **Translation**: LingUI

### Package imports

Path aliases: `@/*` maps to `src/` in both `apps/web/` and `apps/native/`.

Cross-package imports:

- `@mediarium/api/contract`, `@mediarium/api/schemas` — Contract and Zod types
- `@mediarium/db/queries/*` — Query layer (e.g., `@mediarium/db/queries/tracking`, `@mediarium/db/queries/metadata`)
- `@mediarium/db/client`, `@mediarium/db/schema`, `@mediarium/db/migrate`
- `@mediarium/test/setup`, `@mediarium/test/db` — Test setup (Vitest) and DB helpers (in-memory SQLite, seed functions)
- `@mediarium/tmdb/client`, `@mediarium/tmdb/image`
- `@mediarium/core/metadata`, `@mediarium/core/tracking`, `@mediarium/core/imports`, etc.
- `@mediarium/auth/server`, `@mediarium/auth/config`
- `@mediarium/config` — Path constants (`DATA_DIR`, `DATABASE_URL`, `CACHE_DIR`, `BACKUP_DIR`, `AVATAR_DIR`) and TMDB URLs
- `@mediarium/logger` — `createLogger(name)` for structured logging

### Key patterns

**Layered architecture** — Strict separation: `apps/server/ → @mediarium/core/* → @mediarium/db/queries/* → @mediarium/db/client`. Server procedures/routes call core services for all business logic. Core services call query functions for all DB access. Core must **never** import `@mediarium/db/client` directly. Type-only imports from `@mediarium/db/schema` are allowed in core (for `$inferInsert`/`$inferSelect`), but runtime imports are not.

**Query layer** — All Drizzle ORM queries live in `packages/db/src/queries/`, organized by domain (tracking, metadata, discovery, etc.). Plain exported functions, transactions hidden as implementation details. Wildcard export: `"./queries/*": "./src/queries/*.ts"`.

**oRPC queries** use `orpc.*.queryOptions()` with TanStack Query. **Mutations** use `client.*()` directly. **Route loaders** prefetch via `queryClient.ensureQueryData()`.

**Auth guards** — Web routes use `beforeLoad` + `authClient.getSession()`. API procedures use auth middleware that calls `auth.api.getSession()`.

**TMDB images** — Only paths stored in DB. The API server resolves full URLs via `tmdbImageUrl()`. When `IMAGE_CACHE_ENABLED` (default), images are downloaded to disk and served via `/images/:category/:filename`.

**Database IDs** — All app tables use UUIDv7 text PKs via `Bun.randomUUIDv7()`.

**i18n (LingUI)** — All user-facing strings are wrapped with LingUI macros. The `@mediarium/i18n` shared package holds the i18n singleton, locale metadata, and `Intl`-based format utilities. Config lives at the repo root (`lingui.config.ts`). PO catalogs and compiled TS files live in `packages/i18n/src/po/`.

- **JSX text** → `<Trans>` from `@lingui/react/macro`
- **Strings in hooks/components** → `const { t } = useLingui()` from `@lingui/react/macro`, then `` t`string` ``
- **Strings outside React** (plain modules) → `import { msg } from "@lingui/core/macro"` + `import { i18n } from "@mediarium/i18n"`, then ``i18n._(msg`string`)``
- **Pluralization** → `import { plural } from "@lingui/core/macro"`. Use standalone when it's the whole string: `plural(count, { one: "# item", other: "# items" })`. Nest inside `t` only when there's surrounding text: `` t`You have ${plural(count, { one: "# item", other: "# items" })} in your cart` ``
- **DO NOT use** `t(i18n)` — it's deprecated in v5 and removed in v6. Use `i18n._(msg`...`)` instead.
- **Date/number formatting** → use `formatDate`, `formatRelativeTime`, `formatNumber`, `formatBytes` from `@mediarium/i18n/format` (Intl-based, locale-aware). Never use `date-fns` in app code.
- **Native Intl polyfills** → `@formatjs/intl-*` polyfills loaded in `apps/native/src/lib/intl-polyfills.ts` (strict dependency order, with locale data for all 6 languages).
- **Error messages** → Server throws `ORPCError` with `data: { code: AppErrorCode.XXX }`. Clients map codes to localized strings via per-app `error-messages.ts`. Never display `error.message` to users.
- After adding/changing strings, run `bun run i18n:extract`. The Vite and Metro plugins compile `.po` catalogs on the fly — no manual compile step needed.

### Environment variables

Required: `TMDB_API_READ_ACCESS_TOKEN`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`.

Optional:

- `DATA_DIR` — Root for DB + cache (default `./data`). `DATABASE_URL` and `CACHE_DIR` derived from it but overridable.
- `TMDB_API_BASE_URL`, `TMDB_IMAGE_BASE_URL` — Override TMDB endpoints.
- `PUBLIC_API_URL` — Optional public API (the `apps/public-api` service). When unset, update checks read the latest release of `Ares-JC/mediarium` on GitHub, telemetry is never sent, and the Trakt/Simkl import sign-in falls back to Sofa's hosted public API.
- `TRUSTED_ORIGINS` — Extra addresses allowed to sign in (comma-separated), e.g. the Tailscale and LAN addresses.
- `IMAGE_CACHE_ENABLED` — Default `true`. Set `false` for direct TMDB CDN URLs.
- `LOG_LEVEL` — `error`/`warn`/`info`/`debug` (default: `info`).
- OIDC: `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`, `OIDC_ISSUER_URL`, `OIDC_PROVIDER_NAME`, `OIDC_AUTO_REGISTER`, `DISABLE_PASSWORD_LOGIN`.

### Testing

**Vitest** (not Bun's built-in test runner). Always run tests via `bun run test` (never `bun test`).

- **`@mediarium/test`** — Shared test package. `@mediarium/test/setup` is the Vitest setup file (mocks `@mediarium/db/client` with in-memory SQLite, polyfills `Bun.randomUUIDv7`). `@mediarium/test/db` exports the test DB instance, seed helpers (`insertUser`, `insertTitle`, etc.), and `clearAllTables`.
- **`packages/core/test/`** — Unit tests for business logic. Config: `packages/core/vitest.config.ts`.
- **`apps/web/`** — Browser component tests via `@vitest/browser` + Playwright. Config: `apps/web/vitest.config.ts`.
- To add tests to a new package: create a `vitest.config.ts` with `setupFiles: ["@mediarium/test/setup"]`, add `"test": "vitest run"` to scripts, and add the project path to the root `vitest.config.ts` `projects` array. Do **not** add `@mediarium/test` to the package's `devDependencies` — it resolves via hoisted `node_modules`, and adding it would cause `turbo prune` to pull `better-sqlite3` into Docker builds.

### Docker

Single container, single process. Hono serves API + SPA on port 3000. API routes (`/rpc/*`, `/api/*`) mounted first; unmatched routes fall back to `index.html`.

### Releases

Versions and release notes are kept by hand (no Changesets):

- **`CHANGELOG.md`** (repo root, in Spanish) gets an entry for every user-facing change: plain-language bullets for the owner first, then a "Detalles técnicos" list. Newest version on top, with its date.
- **Version** — `@mediarium/server`, `@mediarium/web`, `@mediarium/public-api` and every `packages/*` library share one version (semver). Bump them together in their `package.json` files, the matching `"version"` lines in `bun.lock`, and the `APP_VERSION` default in the `Dockerfile`. Tag the release `vX.Y.Z` and publish it on GitHub: update checks read the latest GitHub release.
- **`@mediarium/native`** keeps its own version, bumped by hand when the mobile apps are built.

## Browser Automation

Use `agent-browser` for web automation (`agent-browser --help` for all commands). Create a local account on first run (the first account is the admin).
