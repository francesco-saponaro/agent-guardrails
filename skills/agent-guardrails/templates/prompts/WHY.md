# Why each line is there

One short reason per line of the prompts in this folder. The prompts are reused, not memorised; what matters is being
able to explain every line. Longer explanations: [../../references/](../../references/).

## TypeScript API setup ([typescript-api.md](typescript-api.md))

| Line | Why |
| --- | --- |
| pnpm | Strict: code can only import what package.json declares, so phantom dependencies fail on my machine. Fast shared store. Frozen lockfile in CI. |
| Hono, zod, Vitest | Small, typed web framework; one zod schema gives the runtime check and the type; fast test runner. |
| "keep it minimal" | Only what the list asks for: no extra packages, folders or abstractions nobody asked for. |
| `"type": "module"` | The project is ESM, which is what NodeNext expects. |
| keep `packageManager` | Pins the pnpm version; Corepack makes every machine and CI use it. An AI rewriting package.json can drop it silently. |
| scripts, `check` | One command runs lint, types and tests, locally and in CI. |
| TypeScript 6, not 7 | TypeScript 7 is the Go rewrite; typescript-eslint is built on the old API and breaks on 7. |
| NodeNext modules | Types resolve imports exactly as Node does at runtime, so code that type-checks also runs. |
| strict | The baseline safety checks: no implicit any, null and undefined handled. |
| noUncheckedIndexedAccess | Not part of strict. `items[0]` and `map[key]` become "value or undefined", so the empty case must be handled. |
| types ["node"] | TypeScript 6 no longer loads every @types package; without it `process`, `Buffer`, `node:crypto` fail. |
| include src and evals | tsc only checks listed folders; the model eval tests live in evals/. |
| imports end in .js | ESM needs the full file name and TypeScript doesn't rewrite paths, so I write the name of the built file. |
| ESLint flat config | `eslint.config.js` is the only format ESLint 9+ supports. |
| typescript-eslint strict | Catches risky shortcuts such as the `!` non-null assertion. |
| no-explicit-any as error | `any` switches checking off. Outside data is `unknown` and goes through zod. Stated so it's never turned down to a warning. |
| ignore dist, coverage, web | Build output and reports are generated; web/ has its own lint setup. |
| v8 coverage | Uses the coverage built into Node: fast, no code rewriting. |
| test runs with --coverage, include src | Every test run shows which lines no test reached, on my machine and in CI. Counting all of src means an untested file shows at 0% instead of quietly missing from the report. |
| text + cobertura | Text: the coverage table in the job log, which CI copies into the run summary. Cobertura: the standard XML report that coverage tools and CI services read. |
| exclude dist | The build copies test files there; without it every test runs twice. |
| integration tests need DATABASE_URL | They need a real Postgres; locally they're skipped, the CI job with a Postgres service runs them. |
| app.ts / server.ts split | The app has the routes, the server opens the port. Tests import the app and call it with `app.request`: no port, fast, same in CI. |
| @hono/node-server | Hono is built on web standards and doesn't open a port by itself; this adapter runs it on Node's HTTP server. |
| GET /health | What Docker, load balancers and deploy jobs call to know the service is up; also the smallest proof the setup works. |
| README headings | Whoever reads the repo sees the assumptions, decisions and limits up front. Limits is honest about what isn't done. The template's comments keep the clarifying questions and the six planning questions in the file, out of sight on GitHub, so they are never forgotten. |
| AGENTS.md from the template | The agent's standing rules (branches, packages, tests, no secrets, scope), so each prompt only carries the task. The settings block sets this repo's choices. |
| approve esbuild | pnpm doesn't run install scripts by default (supply-chain attacks); I approve only the ones I need. |
| don't commit, run pnpm check | I commit in my name after reading the diff; the AI shows real output, not "done". |

## Add-on lines

| Line | Why |
| --- | --- |
| PGlite with Drizzle | Real Postgres running inside Node: no Docker, same SQL as production, a fresh database per test. Drizzle keeps queries typed. |
| Tables only in Drizzle, SQL from drizzle-kit | Written twice (Drizzle code and hand-written SQL), the two drift apart. drizzle-kit generates the SQL from the Drizzle code as numbered migration files in the repo, and the database is built only from those files, so there is one source of truth and every schema change is reviewed in the PR. |
| createDb(dataDir?) | In memory by default for tests; pass a folder when the data should survive a restart. |
| React app in web/, own package.json | The front end stays separate, with its own dependencies and lint. |
| TanStack Query | Server data with caching and retries; loading, error and retry states are visible, not forgotten. |
| Proxy /api | No CORS in development, and the same paths as production behind one domain. |

## GitHub Actions pipeline ([github-pipeline.md](github-pipeline.md))

One line per layer, added with its prompt.

## AI model calls ([ai-model-calls.md](ai-model-calls.md))

One line per layer, added with its prompt.
