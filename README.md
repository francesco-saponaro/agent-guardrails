# agent-guardrails

Rules, templates and a checker that keep coding agents (Claude Code, Codex, Cursor, Copilot) honest in TypeScript
and JavaScript repos: Node, React, and React Native/Expo, with pnpm, npm or yarn.

A coding agent can make a change look finished without it being right: a loosened test, an `any`, a quiet
`--no-verify`, a package nobody asked for, a commit straight to `main`. These guardrails make that hard to do and
easy to spot.

## What it enforces

- **Never on `main`.** Every change goes on a branch and through a pull request with green CI.
- **Ask before adding packages.** Which one, why, and what the alternative without it would be.
- **Tests first,** and never weakened to pass: no `.skip`, no loosened values, no deleted tests.
- **Checks can't be switched off:** no `any`, `@ts-ignore`, `eslint-disable` or `--no-verify`, and no edits to the
  lint, TypeScript, hook or CI config unless asked.
- **Three layers of checks:** a pre-commit hook, CI on every pull request, and a GitHub ruleset that blocks merging
  when CI is red.
- **Security defaults:** zod for all outside input, no secrets in files, no shell strings, protected paths, and
  asking before anything that reaches real users (deploys, `eas update`, store builds).
- **An honest "done":** the real output of the checks, every file changed and why, and what wasn't done.

Each team sets its own choices in one block at the top of its `AGENTS.md`: whether the agent may create branches,
how commits are attributed, which paths are protected, and what needs a yes first.

## What's inside

```
skills/agent-guardrails/
├── SKILL.md                      the rules the agent follows, and how to set up a repo
├── references/
│   ├── stacks.md                 pnpm, npm and yarn side by side; Node, React and Expo specifics
│   ├── typescript-and-lint.md    each strict flag and lint rule, and why
│   ├── ci-and-github.md          the hook, CI, and protecting main
│   ├── security.md               input checking, secrets, APIs, databases, mobile
│   ├── testing.md                tests first, repeatable tests, what to use per stack
│   └── suggested-packages.md     sound defaults (pnpm, Hono, zod, Vitest, Drizzle, Expo…) and why
├── templates/
│   ├── AGENTS.md                 drop-in rules with the settings block
│   ├── github/                   ci.yml, pull_request_template.md, ruleset.json
│   ├── expo/                     ci.yml, eslint.config.js, tsconfig.json for Expo apps
│   ├── eslint.config.js, tsconfig.strict.json, secretlintrc.json, hooks.md
└── scripts/
    └── check-guardrails.mjs      lists what a repo has and what it's missing (no dependencies)
```

## Use it

**Claude Code:** copy `skills/agent-guardrails` into `~/.claude/skills/` (every project) or into a repo's
`.claude/skills/` (that repo only). The agent loads it whenever it writes, tests or commits code, and when you ask it
to set up guardrails.

**Codex, Cursor, Copilot and others:** they read `AGENTS.md`. Copy `templates/AGENTS.md` to the repo root and fill in
the settings block.

**Check any repo:**

```
node skills/agent-guardrails/scripts/check-guardrails.mjs path/to/repo
```

On [Crypto Atlas](https://github.com/francesco-saponaro/crypto-atlas), where these rules were first used:

```
✓ Rules for coding agents: AGENTS.md
✓ One lockfile: pnpm (pnpm-lock.yaml)
✓ Node version pinned: 24
✓ Package manager version pinned: pnpm@10.28.0
✓ One command runs every check: check: pnpm lint && pnpm typecheck && pnpm test
✓ Tests: test: vitest run
✓ Pre-commit hook: simple-git-hooks: pnpm secrets && pnpm check
✓ Secret scan: secretlint
✓ .env files ignored: .gitignore covers .env
✓ CI on pull requests: 1 workflow file(s)
✓ CI installs exactly the lockfile: frozen install found
✓ CI can only read the repo: contents: read
✓ Pull request checklist: .github/pull_request_template.md
✓ Strict TypeScript: strict + noUncheckedIndexedAccess
✓ Lint bans `any`: eslint.config.js
✓ No checks switched off in code: no any / ts-ignore / eslint-disable

16 in place, 0 missing, 0 to look at
```

A repo with nothing in place gets a ✗ for each missing guardrail and the fix for it, and the command exits with
code 1, so it can run in CI too.

## Where it comes from

These rules started as the `AGENTS.md` of Crypto Atlas, a cryptographic inventory. Each one exists because
something went wrong without it, or nearly did: a commit that landed on `main`, a test that could have been
loosened, a package that wasn't needed, a scanner result treated as "all clear" when it was empty.

## License

MIT
