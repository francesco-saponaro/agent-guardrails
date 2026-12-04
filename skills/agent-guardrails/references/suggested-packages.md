# Suggested packages

Sound defaults to **propose** when a need comes up. Rule 6 still applies: say which package, why, and the
alternative without it, then wait for a yes. If the repo already uses something else that does the job, keep it.

## First: do you need a package at all?

Every package is code you didn't read, from people you don't know, updated without you. Before proposing one,
check whether the platform already does it:

| Need | Built in |
| --- | --- |
| HTTP requests | `fetch` (Node 18+, browsers, React Native) |
| Unique ids | `crypto.randomUUID()` |
| Deep copy | `structuredClone()` |
| Dates and numbers for people | `Intl.DateTimeFormat`, `Intl.NumberFormat`, `Intl.RelativeTimeFormat` |
| Small scripts' tests | `node:test` and `node:assert` |
| Reading `.env` files | `node --env-file=.env` (Node 20.6+) |
| Running a child process safely | `node:child_process` `execFile` / `spawn` |
| Utility helpers (`groupBy`, `uniq`…) | `Object.groupBy`, `new Set()`, array methods: write the two lines |

Prefer packages with few dependencies of their own, recent releases, and more than one maintainer.

## Package manager: pnpm

| Why | |
| --- | --- |
| **Strict `node_modules`** | Code can only import packages it lists in its own `package.json`. With npm's flat folder, code can accidentally import a package that is only there because something else needs it ("phantom dependency"), and it breaks when that something changes. |
| **Safer installs by default** | Since pnpm 10, dependencies' install scripts (`postinstall`, a common way malware runs) are blocked unless you approve them (`pnpm approve-builds`). Since pnpm 11, versions published less than a day ago aren't installed by default (`minimumReleaseAge`), and most malicious releases are caught and pulled within that window. |
| **Fast, small on disk** | Each version of a package is stored once on the machine and linked into every project. |
| **Workspaces built in** | Monorepos with `pnpm --filter`, no extra tool. |
| **Pinned per repo** | `"packageManager"` in `package.json`, so everyone and CI use the same version. |

npm and Yarn are fine if the repo already uses them (`references/stacks.md`); switch only as its own agreed change.

## Language and checks

| Package | Use it for | Why |
| --- | --- | --- |
| **TypeScript** | Every file | Types catch whole classes of bugs before running; with the strict flags (`typescript-and-lint.md`) it catches the rest of the common ones. |
| **zod** | Checking all outside input | One schema gives both the runtime check and the TypeScript type, so they can never disagree. Clear error messages you can return to the caller. |
| **ESLint + typescript-eslint** | Lint | The `strict` preset bans the shortcuts (`any`, `!`) that hide bugs. |
| **tsx** | Running TypeScript scripts (`tsx scripts/seed.ts`) | No build step for scripts and CLIs. |
| **secretlint** (or gitleaks) | Secret scan in the hook and CI | Catches keys and tokens before they are committed. |
| **simple-git-hooks** | The pre-commit hook | One tiny package, configured in `package.json`, installed by `prepare` on every clone. |

## Server

| Package | Use it for | Why |
| --- | --- | --- |
| **Hono** | HTTP APIs | Built only on Web Standards (`Request`, `Response`, `fetch`) with zero dependencies: you install what you use and nothing else. Very small (the `hono/tiny` preset is under 14 kB minified; Express is several hundred) and fast (a regular-expression router, no loops over routes). The same code runs on Node, Bun, Deno, Cloudflare Workers and AWS Lambda, so moving later is not a rewrite. Security middleware is built in (`bodyLimit`, `secureHeaders`, `cors`, `csrf`). Testing needs no server: `app.request("/path")` returns a `Response`. First-class TypeScript, including a typed client for the frontend. |
| **@hono/node-server** | Running Hono on Node | The official adapter. |
| **Drizzle ORM** + drizzle-kit | Database access and migrations | Queries look like SQL and are fully typed; migrations are plain SQL files you can read and review in the PR; no heavy runtime or code generation step. |
| **PGlite** | Real Postgres in tests and local demos | A real Postgres engine compiled to WebAssembly, in-process: tests exercise real constraints and migrations with nothing to install. Note: one process at a time per data folder. |

## Frontend

| Package | Use it for | Why |
| --- | --- | --- |
| **Vite** | React web apps | Fast dev server, simple config, a dev proxy so the API needs no CORS. |
| **Vitest** | Tests (Node and web) | Same config world as Vite, native TypeScript and ESM, Jest-compatible API. |
| **@testing-library/react** + jsdom | Component tests | Tests what a person sees, by role and text. |

## React Native / Expo

| Package | Use it for | Why |
| --- | --- | --- |
| **Expo** (managed, with Continuous Native Generation) | The app | Native projects generated from config, so upgrades are mostly a version bump. |
| **expo-router** | Navigation | File-based routes, typed links, deep links handled for you. |
| **jest-expo** + **@testing-library/react-native** | Tests | The preset mocks the native modules Expo apps use. |
| **expo-secure-store** | Tokens on the device | Keychain on iOS, Keystore on Android; never AsyncStorage for secrets. |
| **eslint-config-expo** | Lint base | Set up by `npx expo lint`; add the strict rules on top. |
| **expo-doctor** | Health check in CI | Finds packages that don't match the SDK before the build does. |
| **zod** | Deep links, push payloads, API responses | The same reason as on the server: outside input. |

## Usually say no to

| Instead of | Prefer | Why |
| --- | --- | --- |
| `moment` | `Intl`, or `date-fns` if you really need date maths | moment is large and in maintenance mode. |
| `lodash` (whole library) | Built-ins, or one function written in place | Most of it is in the language now. |
| `request`, `axios` for simple calls | `fetch` | Built in everywhere, including React Native. |
| `dotenv` on Node 20.6+ | `node --env-file` | Built in. |
| A new state, form or UI library when the repo has one | The one the repo already uses | Two ways of doing the same thing doubles what everyone must learn. |
