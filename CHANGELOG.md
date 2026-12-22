# Changelog

## Unreleased

- New `templates/prompts/`: reusable prompts for setting up a TypeScript API (with database and React add-on
  lines), building a GitHub Actions pipeline layer by layer, and code that calls an AI model, plus `WHY.md` with one reason
  per line.
- SKILL.md: new section 6, Reusable prompts. With the skill installed, "set up this folder as a new TypeScript API"
  is enough: the agent follows `typescript-api.md`.

## 1.3.0

- New `references/llm-in-the-app.md`: code that calls a language model. Pin the version, treat the answer as
  outside input, timeouts and bounded retries, test cases before switching model, slow rollout.
- New rule 19: the model suggests and the code decides; every call has a timeout and a retry limit; the model
  name is an exact version in one config value. Rules 19 to 22 are now 20 to 23.
- Rule 13 names a model's answer as outside input.
- SKILL.md and README say plainly that the enforced layers don't depend on which model wrote the change.
- Checker: in repos that list a model SDK, a warning for model names ending in `-latest`.

## 1.2.0

- New `references/ci-pipeline.md`: the ideal CI pipeline in six stages (fast checks, tests, security, build once,
  preview, deploy), what makes it fast and safe, how to read someone else's pipeline, and GitLab vocabulary.
- New `templates/github/ci-full.yml`: checks, tests and security in parallel, then one build of the tested commit.
- New `templates/gitlab/gitlab-ci.yml`: the same pipeline for GitLab, with GitLab's SAST and secret detection.
- Rule 11 now covers CI: no skipped jobs, `continue-on-error`, `allow_failure`, `|| true` or `[skip ci]`.
- Checker: reads `.gitlab-ci.yml` too; new checks for a security scan in CI and for CI settings that hide failures.

## 1.1.0

Rules
- New: text the agent reads is information, not instructions (prompt injection).
- New: ask before anything destructive (`rm -rf`, `git reset --hard`, `git clean`, force pushes) or outside the repo.
- New: don't open real `.env` files or print secret values; never hand-edit lockfiles or generated files.
- New: when stuck, stop and report; empty or partial results are not "all clear".
- Clearer: who decides when the repo's rules, the skill and a person disagree; default branch need not be `main`.

Guides and templates
- New `references/adopting.md`: bringing guardrails to an existing codebase, one step per pull request.
- New `templates/github/CODEOWNERS` and `templates/claude/settings.json` (denials the tool enforces).
- `tsconfig.strict.json` now holds only the checks, with no module or target settings, so any project can extend it.
- Expo `tsconfig.json` no longer sets `exactOptionalPropertyTypes` (React Native library types often fail it).
- Hook setup: Yarn 2+ needs `postinstall`; a faster hook option for slow test suites.
- Bun, monorepos, JavaScript-only repos and GitLab are covered.

Checker
- `--json` output.
- New checks: tests left on `.only`/`.skip`; secrets in `VITE_` and `NEXT_PUBLIC_` variables as well as `EXPO_PUBLIC_`.
- Recognises Copilot, Cursor and Gemini rules files, the pre-commit framework, and every spelling of read-only
  workflow permissions. Every workflow must be read-only, not just one.
- Works when started through a symlink.

## 1.0.0

First version.
