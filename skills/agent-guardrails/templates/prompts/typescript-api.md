# TypeScript API setup prompt

Start in an empty folder: `mkdir <name> && cd <name> && git init` and open your coding agent there. With the skill installed,
one line is enough: "Use the agent-guardrails skill to set up this folder as a new TypeScript API" (add "with the database
add-on" or "with the React add-on" when needed). Without the skill, send the prompt below. Why each line is there:
[WHY.md](WHY.md).

## Before building: one round of questions

When asked through the skill, first ask these together, in one message, each with its default, then wait once:

1. Database add-on (PGlite + Drizzle, with migrations)? Default: no
2. React app in web/? Default: no
3. Hono, zod and Vitest? Default: yes
4. pnpm? Default: yes
5. Anything to add or leave out? Default: nothing

If the request already answers a question ("with the database add-on"), don't ask it. If the person says "go", "defaults" or presses Enter, build with the defaults. Never ask one question at a time, and never ask again after this round.

---

Set up a TypeScript API in this folder with pnpm, Hono, zod and Vitest. Keep it minimal: only what this list asks for.

- `package.json`: `"type": "module"`, and keep the `packageManager` field. Scripts: `dev` (tsx watch src/server.ts), `test` (vitest run --coverage), `lint`, `typecheck` (tsc --noEmit), and `check` running lint, typecheck and test in that order.
- TypeScript 6, not 7: typescript-eslint doesn't support 7 yet. tsconfig: NodeNext modules, strict, noUncheckedIndexedAccess, types ["node"], include src and evals. Relative imports end in .js.
- ESLint flat config: typescript-eslint strict, `no-explicit-any` as an error, ignoring dist, coverage and web.
- Vitest: v8 coverage with the text and cobertura reporters, counting every file in src (coverage include src/**/*.ts) so an untested file shows at 0% instead of being left out; add coverage/ to .gitignore. Exclude dist, and exclude *.integration.test.ts unless DATABASE_URL is set.
- src/app.ts exports the Hono app with GET /health; src/server.ts serves it on port 3000 with @hono/node-server; one test calls it through app.request, without starting a server.
- README from the agent-guardrails template (templates/README.md): the headings Assumptions, Plan, Decisions, Limits, Next steps, keeping its two comments with the questions. Copy the agent-guardrails template (templates/AGENTS.md) to AGENTS.md and fill in its settings block: branches: human, attribution: none, pnpm, and .github/ as a protected path.

If pnpm blocks esbuild's build script, approve it. Don't commit: run pnpm check and tell me the result.

---

## Add-on lines (paste into the list above when needed)

Database:

- PGlite with Drizzle: an assets table (name, version, seen_at defaulting to now), a createDb(dataDir?) that runs in memory by default, and one test that inserts a row and reads it back. Write the tables only once, in Drizzle (src/db/schema.ts): add drizzle-kit, a db:generate script that writes the SQL into drizzle/ as numbered migration files committed to the repo, and have createDb apply those migrations with Drizzle's migrator, never its own CREATE TABLE.

Screen:

- A Vite React app in web/ with its own package.json and TanStack Query. One page calls /api/health and shows loading, an error with a retry button, and the result. Proxy /api to localhost:3000 without the prefix.
