# The ideal CI pipeline

`ci-and-github.md` sets up the minimum: one job that runs the same checks as the pre-commit hook. This file is the
target to grow towards. Templates: `templates/github/ci-full.yml` and `templates/gitlab/gitlab-ci.yml`.

A good pipeline is **fast, runs only what's needed, catches security problems, and makes releasing boring**.
Re-running the local checks is only its first stage.

## The stages

| Stage | Jobs | Goal |
| --- | --- | --- |
| **1. Fast checks** (under 2 min) | Install from the lockfile, lint, formatting, type check, secret scan | Fail in seconds on the cheap mistakes |
| **2. Tests, in parallel** | Unit tests (split across machines when the suite is large), integration tests against a real database in a container | Prove behaviour. Publish test results and coverage to the pull/merge request |
| **3. Security** | Dependency audit (known CVEs in packages), dependency review on PRs (new risky packages), static analysis (SAST, e.g. Semgrep or CodeQL), container image scan (e.g. Trivy), licence check | Catch vulnerabilities before merge, not after |
| **4. Build once** | Build the artefact or Docker image, tag it with the commit SHA, store it | The exact artefact that was tested is the one deployed: "build once, deploy many" |
| **5. Preview and end-to-end** | Deploy each PR/MR to a temporary environment; a few end-to-end tests on the critical paths | Reviewers click through the real change |
| **6. Deploy** (after merge) | Staging automatically; production with an approval or gradually (canary); smoke tests after deploy; one-click rollback | Releasing is routine and reversible |

Stages 1 to 3 run on every pull/merge request. Stage 4 runs when 1 to 3 pass. Stages 5 and 6 come later, when the
project has environments to deploy to.

## What makes it good, not just long

- **Fast.** Aim for under about 10 minutes on a pull request, or people stop waiting for it and merge anyway.
  - Cache dependencies (`cache: pnpm` in `actions/setup-node`, `cache:` keyed on the lockfile in GitLab).
  - Run independent jobs in parallel. Use `needs` so a job starts as soon as the jobs it depends on finish, instead
    of waiting for a whole stage.
  - Cancel outdated runs when a new commit is pushed (`concurrency` on GitHub, `interruptible: true` on GitLab).
- **Cheapest first.** Lint and types before tests, tests before builds. A typo fails in seconds, not after a
  ten-minute build.
- **Only what changed.** In a monorepo, run each package's or area's pipeline only when its files change:
  GitHub `paths` filters or a changed-files step; GitLab `rules: changes:` and child pipelines (`trigger:`), one per
  area. A change to the web app doesn't rebuild the connectors.
- **Test the merged result.** Test the code as it will be after merging into main, not only the branch on its own:
  GitHub's merge queue or the default `pull_request` merge commit; GitLab "merged results pipelines". This catches
  "fine on my branch, broken on main".
- **Same checks as local.** The pre-commit hook is a fast subset of stage 1, so CI rarely fails on something a
  developer could have caught in seconds.
- **Reliable.** A flaky test is fixed or quarantined within days. A pipeline people don't trust gets re-run until
  green, and then it isn't a check any more.
- **No hidden failures.** No `continue-on-error: true`, `allow_failure: true` or `|| true` to turn a red job green.
  If a job isn't worth failing the pipeline, delete it. The checker flags these.
- **Secure itself.** Read-only permissions by default; secrets only in protected CI variables or environment
  secrets, never in the repo; third-party actions and images pinned (a commit SHA or a digest, updated by
  Dependabot or Renovate); never run untrusted pull request code with write access (`pull_request_target`).
- **Visible.** Test results, coverage and security findings appear in the pull/merge request, so reviewers see them
  without opening logs.
- **Required.** Every job that guards quality is a required status check on main (`ruleset.json` lists `check`; with
  `ci-full.yml` list `checks`, `test`, `security` and `build`).

## Reading someone else's pipeline

When shown a pipeline (in an interview or a new job), look for:

| You see | It means |
| --- | --- |
| Stages in a row (e.g. check → areas → test) | Ordered steps; jobs inside one stage run in parallel |
| Trigger jobs and "Downstream" / "child" pipelines | A monorepo split by area; each area's pipeline runs only when needed |
| "merged results" | The merge with main is tested, not just the branch |
| A job scanning images (e.g. `vuln-third-party-images`) | Supply-chain security: known vulnerabilities in containers they didn't build |
| Tests and Code Quality tabs | Results and quality reports collected into the merge request |
| Environments, manual "play" buttons | Deploys, with a person approving production |

## What an agent does about CI

- Never weakens it: no skipping jobs, no `continue-on-error`, no `allow_failure`, no `|| true`, no lowering a
  threshold, no `[skip ci]` (rule 11). If CI is red, fix the cause.
- Proposes pipeline changes as their own pull request, after asking (CI files are a protected path).
- When CI is slow, measures first (which job takes the time) and proposes caching, parallel jobs or change filters,
  not removing checks.

## GitLab words

`.gitlab-ci.yml` (the pipeline file), **stage** and **job**, **rules** (when a job runs), **needs** (start as soon as
these jobs finish), **trigger / child pipeline** (a pipeline started by another), **artifacts** (files passed
between jobs), **environments** (staging, production), **merge request pipeline** and **merged results pipeline**,
**protected branches** and **protected variables** (secrets).
