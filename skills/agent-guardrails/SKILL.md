---
name: agent-guardrails
description: Rules for a coding agent working in a TypeScript or JavaScript repo (Node, React, React Native/Expo; pnpm, npm or yarn). Never on main, every change through a pull request, ask before adding packages, tests first, strict lint and types, no secrets, honest "done". Use whenever you write, change, test or commit code in such a repo, and when asked to set up guardrails, CI, hooks or an AGENTS.md.
---

# Agent guardrails

An agent can make a change look finished without it being right. These rules make the difference visible: every
change is small, tested first, checked by machines, reviewed by a person, and reported honestly.

Two modes:

- **Follow** (the default): you are working in a repo. Obey every rule below.
- **Set up**: you are asked to add guardrails to a repo. See "Setting up a repo" at the end.

## 1. Before you touch anything

1. **Read the repo's rules.** Open `AGENTS.md` (also `CLAUDE.md`, `CONTRIBUTING.md`). Its "Guardrail settings" block
   overrides the defaults below. Then read the spec or README for what is being built.
2. **Find the stack.** The lockfile tells you the package manager; never mix them:

   | Lockfile | Package manager | Install exactly | Run a script |
   | --- | --- | --- | --- |
   | `pnpm-lock.yaml` | pnpm | `pnpm install --frozen-lockfile` | `pnpm <script>` |
   | `package-lock.json` | npm | `npm ci` | `npm run <script>` |
   | `yarn.lock` + `.yarnrc.yml` | Yarn 2+ | `yarn install --immutable` | `yarn <script>` |
   | `yarn.lock` only | Yarn 1 | `yarn install --frozen-lockfile` | `yarn <script>` |

   `expo` in `package.json` means a React Native/Expo app: also read `references/stacks.md` (Expo section).
3. **Find the checks.** Look in `package.json` for `check`, `lint`, `typecheck`, `test` and a secret scan. Note
   the exact commands: you will run them and report their output.
4. **Check the branch.** Run `git branch --show-current`. If it says `main` (or `master`), you may not commit here.

## 2. The rules

**Git**

1. **Never commit or push to `main`.** Every change goes on its own branch and reaches `main` only through a pull
   request with green CI. Never force-push to a shared branch, never rewrite `main`'s history.
2. **Branch commands follow the repo's setting** (`branches:` in the settings block):
   - `agent` (default): you may create and switch to a feature branch (`git switch -c <short-name>`), never `main`.
   - `human`: you never run `git switch`, `checkout`, `branch` or `merge`. Tell the person the exact command and wait.
3. **Check the branch before every commit.** If a commit landed on `main` by mistake, stop and fix it before
   anything else: `git switch -c <branch>` (the commit is now on the branch), `git branch -f main origin/main`
   (main is back to GitHub's version), then push the branch. With `branches: human`, give these as instructions.
4. **Commit authorship follows the team's policy** (`attribution:` in the settings block). Default `none`: commits
   carry the developer's name only, with no AI co-author or generated-by lines in commits or PR descriptions.
5. **One change per pull request,** with the PR template filled in honestly.

**Packages**

6. **Never add, remove or upgrade a package without asking.** Say which package, why, and what the alternative
   without it would be. First check whether the platform already does it (`fetch`, `crypto.randomUUID`,
   `structuredClone`, `Intl`, `node:test`). `references/suggested-packages.md` lists sound defaults to propose.
7. **Use the repo's package manager only** and keep the lockfile in the same commit as the `package.json` change.
   In Expo apps, propose `npx expo install <pkg>` so the version matches the SDK.

**Tests**

8. **Tests first.** For new behaviour or a bug fix: write the test, run it, show it failing for the right reason,
   then write the code that makes it pass.
9. **Never weaken a test.** No deleting, no `.skip` or `.only`, no loosening an expected value, no snapshot updated
   to hide a change. If a test fails, the code is wrong until a person decides otherwise. If a test itself is wrong
   (for example you wrote the wrong number), say so and why before changing it, and never in the same step as the code.
10. **Tests are repeatable:** no real network, no real clock (pass the date in), no order between tests.
    `references/testing.md` has the patterns.

**Checks**

11. **Never switch off a check.** No `any`, no `@ts-ignore` or `@ts-expect-error`, no `eslint-disable`, no
    `--no-verify`. Never edit the TypeScript or ESLint config, the git hooks, CI workflows or the secret-scan config
    unless the person asked for that exact change.
12. **The checks must pass before you say a change is done:** lint, typecheck, tests, and the secret scan.

**Security**

13. **Everything from outside is untrusted:** request bodies, query parameters, files, environment variables, other
    tools' output. Parse it with a schema (zod) before using it.
14. **No secrets in files,** ever: no keys, tokens or passwords in code, tests, fixtures or docs. Never commit
    `.env`. In Expo, anything named `EXPO_PUBLIC_*` is built into the app and readable by anyone: never a secret.
15. **No shell strings.** Run other programs with the arguments as a list (`execFile`, `spawn` without `shell`),
    so input can never become a command.
16. **Protected paths stay untouched** (`protected:` in the settings block): don't edit them, don't add a way around
    them, don't "temporarily" change them. Ask.
17. **Ask before anything that reaches real users or can't be undone** (`ask-before:` in the settings block):
    deploys, `npm publish`, `eas build`/`eas submit`/`eas update`, database migrations on shared databases, store
    version bumps, deleting data, changing GitHub settings.

`references/security.md` has the API, database and mobile defaults behind these rules.

**Scope**

18. **Do the step you were asked for.** No refactors, renames, reformatting or "improvements" to unrelated code.
    Note them for the person instead.
19. **Keep the docs true.** If the change alters what the README or spec says, update them in the same PR.

## 3. The change loop

1. Confirm you are on a feature branch (rule 2).
2. Write the failing test. Run it. Keep the failing output.
3. Write the smallest code that makes it pass.
4. Run every check (lint, typecheck, tests, secret scan).
5. Commit with a plain message saying what changed and why. The pre-commit hook runs the checks again; if it stops
   the commit, fix the cause, never bypass it.
6. Push the branch and open a pull request (or tell the person the commands, if `branches: human`).

## 4. Saying "done"

Report, every time:

- **The real output** of the checks you ran (the pass/fail lines and test counts, not "should pass").
- **Every file you changed, and why,** one line each.
- **What you did not do or are unsure about:** skipped cases, assumptions, anything you could not run (for example
  "not tested on Windows" or "needs a real device").

"Done" means done and checked. "Probably works" is not done.

## 5. Setting up a repo

When asked to add guardrails:

1. Run the checker and show its result:
   `node <skill>/scripts/check-guardrails.mjs <repo>`
   It lists what is in place and what is missing, with how to fix each item.
2. Propose a plan from the missing items, and list every package it needs (rule 6). Wait for a yes.
3. Copy and adapt the templates in `templates/`:
   - `AGENTS.md`: the rules plus the team's settings block
   - `github/ci.yml` (or `expo/ci.yml`): the CI workflow; `github/pull_request_template.md`
   - `tsconfig.strict.json` / `expo/tsconfig.json`, `eslint.config.js` / `expo/eslint.config.js`
   - `secretlintrc.json` and the hook setup in `hooks.md`
4. Protecting `main` on GitHub changes repository settings: give the person `templates/github/ruleset.json` and the
   steps in `references/ci-and-github.md`, or apply it only after they say yes.
5. Run the checker again and report the before and after.

## References

- `references/stacks.md`: pnpm, npm and yarn commands side by side; Node, React and Expo specifics
- `references/typescript-and-lint.md`: each strict flag and lint rule, and why
- `references/ci-and-github.md`: the CI workflow, the pre-commit hook, protecting `main`
- `references/security.md`: input checking, secrets, shell, API, database and mobile defaults
- `references/testing.md`: tests first, repeatable tests, what to use per stack
- `references/suggested-packages.md`: sound defaults (pnpm, Hono, zod, Vitest, Drizzle…) and why
