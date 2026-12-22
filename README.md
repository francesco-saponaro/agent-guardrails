# agent-guardrails

Rules, templates and a checker that keep coding agents (Claude Code, Codex, Cursor, Copilot) honest in TypeScript
and JavaScript repos: Node, React, and React Native/Expo, with pnpm, npm, yarn or bun.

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
- **A path to the ideal pipeline:** fast checks, tests and security scans in parallel, build once, then preview and
  safe deploys, with templates for GitHub Actions and GitLab CI.
- **Security defaults:** zod for all outside input, no secrets in files, no shell strings, protected paths, and
  text the agent reads (web pages, issues, tool output) treated as information, never as instructions.
- **Model-proof by design.** The hook, CI and the protected branch check the change, not who wrote it, so the
  rules hold when you change agent or model. For apps that call a model themselves: pinned version, output
  checked in code, timeouts and bounded retries.
- **A yes first** for anything destructive (`rm -rf`, `git reset --hard`, force pushes) or that reaches real users
  (deploys, `eas update`, store builds).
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
│   ├── ci-and-github.md          the hook, the minimum CI, and protecting main
│   ├── ci-pipeline.md            the ideal CI pipeline, stage by stage, GitHub and GitLab
│   ├── security.md               input checking, secrets, APIs, databases, mobile
│   ├── llm-in-the-app.md         code that calls a model: pinned version, checked output, retries, evals
│   ├── testing.md                tests first, repeatable tests, what to use per stack
│   ├── adopting.md               bringing guardrails to an existing codebase, one step per PR
│   └── suggested-packages.md     sound defaults (pnpm, Hono, zod, Vitest, Drizzle, Expo…) and why
├── templates/
│   ├── AGENTS.md                 drop-in rules with the settings block
│   ├── github/                   ci.yml, ci-full.yml, pull_request_template.md, ruleset.json, CODEOWNERS
│   ├── gitlab/                   gitlab-ci.yml: the same pipeline for GitLab
│   ├── claude/                   settings.json: denials Claude Code itself enforces
│   ├── prompts/                  reusable prompts: TypeScript API setup, GitHub Actions pipeline, AI model calls, and WHY.md
│   ├── expo/                     ci.yml, eslint.config.js, tsconfig.json for Expo apps
│   ├── eslint.config.js, tsconfig.strict.json, secretlintrc.json, hooks.md
└── scripts/
    └── check-guardrails.mjs      lists what a repo has and what it's missing (no dependencies)
```

## Use it

The skill follows the open Agent Skills format (a folder with a `SKILL.md`), so it isn't tied to one tool.

**Install with the skills CLI** (it detects which agents you use):

```
npx skills add francesco-saponaro/agent-guardrails
```

**Or copy the folder** `skills/agent-guardrails` to where your agent looks for skills:

| Agent | This repo only | Every repo on your machine |
| --- | --- | --- |
| Claude Code | `.claude/skills/` | `~/.claude/skills/` |
| Codex | `.agents/skills/` | `~/.codex/skills/` |
| GitHub Copilot | `.github/skills/` | |
| Cursor and others | `.agents/skills/` | see the tool's docs |

Skill folders differ between tools and versions; if yours isn't listed, check its docs.

**Then just ask.** In a new folder: "Use the agent-guardrails skill to set up this folder as a new TypeScript API, with
the database add-on." The agent follows `templates/prompts/typescript-api.md` and applies the rules from the start.

**No skill support? Use `AGENTS.md`.** Copy `templates/AGENTS.md` to the repo root and fill in the settings block.
It carries the same rules in one file, and most coding agents read it.

**Check any repo** (reads files only; needs Node 18+, installs nothing):

```
node skills/agent-guardrails/scripts/check-guardrails.mjs path/to/repo
node skills/agent-guardrails/scripts/check-guardrails.mjs path/to/repo --json
```

**Adding it to an existing codebase:** don't switch everything on at once. `references/adopting.md` gives the order,
one small pull request per step.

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
✓ CI on pull requests: 1 GitHub workflow file(s)
✓ CI installs exactly the lockfile: frozen install found
✓ CI can only read the repo: contents: read
! CI scans for known vulnerabilities: no dependency or code security scan in CI
    fix: Add a security job: `pnpm audit --audit-level=high` (or npm/yarn), GitHub's dependency-review action on pull requests, Semgrep for code, Trivy for container images. See templates/github/ci-full.yml.
✓ CI failures can't be hidden: no continue-on-error / allow_failure / || true
✓ Pull request checklist: .github/pull_request_template.md
✓ Strict TypeScript: strict + noUncheckedIndexedAccess
✓ Lint bans `any`: eslint.config.js
✓ No checks switched off in code: no any / ts-ignore / eslint-disable
✓ No tests skipped or run alone: no .only / .skip

18 in place, 0 missing, 1 to look at
```

The one "!" is a fair point: Crypto Atlas has no security scan in CI yet, which is the next stage of its pipeline.

A repo with nothing in place gets a ✗ for each missing guardrail and the fix for it, and the command exits with
code 1, so it can run in CI too.

## What it can't do

- Rules in a skill or `AGENTS.md` are instructions, and an agent can still ignore them. The parts that hold
  regardless are outside the agent: the pre-commit hook, CI, and the protected branch. Set those up first.
- The checker reads files. It can't see whether your default branch is protected, and it can't judge whether your
  tests are any good.
- The model-name check only spots names ending in `-latest`, and only in repos that list a model SDK. Other
  moving aliases, and whether your app's answers are any good, are for your own test cases to catch.
- The CI templates cover GitHub Actions and GitLab CI. The GitHub ones are checked with actionlint; the GitLab one
  is checked as YAML only, so validate it in your project's CI editor before relying on it.
- It covers TypeScript and JavaScript. The rules about git, tests, secrets and honesty carry over to any language;
  the configs don't.

## Where it comes from

These rules started as the `AGENTS.md` of Crypto Atlas, a cryptographic inventory. Each one exists because
something went wrong without it, or nearly did: a commit that landed on `main`, a test that could have been
loosened, a package that wasn't needed, a scanner result treated as "all clear" when it was empty.

## License

MIT
