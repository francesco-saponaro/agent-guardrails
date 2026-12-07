# CI, the pre-commit hook, and protecting main

Three layers, each catching what the one before missed:

1. **The pre-commit hook**, on the developer's computer: stops a bad commit before it exists.
2. **CI**, on GitHub: runs the same checks on a clean machine for every pull request, in case the hook was skipped.
3. **The ruleset on `main`**: nothing merges without a pull request and a green CI run.

## 1. The pre-commit hook

`simple-git-hooks` (tiny, no dependencies) runs a command before every commit. Setup in `templates/hooks.md`:

```json
{
  "scripts": { "prepare": "simple-git-hooks" },
  "simple-git-hooks": { "pre-commit": "pnpm secrets && pnpm check" }
}
```

`prepare` runs after every install, so the hook is installed on every clone without anyone remembering (Yarn 2+
doesn't run `prepare` on install: use `postinstall` there). Husky, Lefthook or the pre-commit framework do the same
job; keep whichever the repo already has.

If the test suite takes more than about a minute, people start skipping the hook. Then run the fast checks in the
hook (secret scan, lint, typecheck) and leave the tests to a `pre-push` hook and CI. The team decides; the agent
doesn't shorten the hook on its own.

Secret scan first: it is fast, and a leaked key is the one mistake that can't be undone by a later commit.

`git commit --no-verify` skips the hook. Agents never use it. A person can, which is why CI exists.

## 2. CI (`templates/github/ci.yml`)

What the template does, and why:

| Line | Why |
| --- | --- |
| `on: pull_request` and `push: branches: [main]` | Every PR is checked before merge; `main` is re-checked after. |
| `permissions: contents: read` | The job can read the code and nothing else. Code from a pull request runs here, so it must not be able to push, delete or change the repo. |
| `concurrency` with `cancel-in-progress: true` | A new push cancels the old run, so nobody waits on an outdated result. |
| `timeout-minutes: 10` | A stuck run stops instead of burning minutes for hours. |
| Node version from `.nvmrc` | CI and laptops run the same Node. |
| Frozen install (`--frozen-lockfile`, `npm ci`, `--immutable`) | If `package.json` and the lockfile disagree, fail instead of quietly installing other versions. |
| `secrets`, then `check` | The same commands as the hook. One failure turns the run red. |

For other package managers change two lines: the setup step and the install command (comments in the template).
Expo apps use `templates/expo/ci.yml`, which adds `expo-doctor`.

This one job is the minimum. The full pipeline (separate jobs for checks, tests and security running in parallel,
then one build, then preview and deploy) is in `ci-pipeline.md`, with `templates/github/ci-full.yml`.

Stricter, for teams that want it: pin each action to a full commit SHA instead of a tag (`actions/checkout@<sha>`),
because a tag can be moved to different code; let Dependabot or Renovate propose the updates. And never use
`pull_request_target` with a checkout of the pull request's code: it runs untrusted code with write access.

Keep CI offline-safe: tests must not call real servers, so CI never depends on the internet being up.

## 3. Protect `main` (GitHub ruleset)

This changes repository settings, so only a person with admin rights does it, or the agent after a clear yes.

**By hand:** Settings → Rules → Rulesets → New branch ruleset:

- Name: `Protect main`, Enforcement: **Active**
- Target branches: **Include default branch**
- Tick **Restrict deletions** and **Block force pushes**
- Tick **Require a pull request before merging** (approvals: 0 for a solo repo, 1 or more for a team)
- Tick **Require status checks to pass**, click "Add checks" and pick **`check`** (the CI job's name). The check
  only appears in the list after CI has run once.

**With the GitHub CLI** (after a yes): edit `templates/github/ruleset.json` if needed, then

```
gh api repos/<owner>/<repo>/rulesets -X POST --input templates/github/ruleset.json
```

**Prove it works:** on a branch, break a rule in the code (for example loosen a security check) so a test fails. The
hook stops the commit. Commit with `--no-verify` (a person, on purpose, for the demo), push, open a PR: CI goes red
and the merge button is blocked. Close the PR and delete the branch afterwards.

## CODEOWNERS: locking the protected paths

`templates/github/CODEOWNERS` goes in `.github/`. With **Require review from Code Owners** ticked in the ruleset
(set `"require_code_owner_review": true` in `ruleset.json`), a change to CI, the lint or TypeScript config,
`AGENTS.md` or any path you list can't merge until a named person approves it. That makes the `protected` list
enforced by GitHub rather than by the agent's good behaviour.

Also worth switching on in the repository's security settings: **secret scanning** and **push protection**, which
refuse a push that contains a recognised key.

## Not on GitHub?

The three layers are the same everywhere; only the file names change. On GitLab: copy
`templates/gitlab/gitlab-ci.yml` to `.gitlab-ci.yml` (checks, tests, an audit and GitLab's own SAST and secret
detection, then a build, on merge requests and the default branch); Settings → Repository
→ Protected branches (no direct pushes to the default branch); Settings → Merge requests → "Pipelines must
succeed"; and a `CODEOWNERS` file with "Code owner approval". Merge request templates live in
`.gitlab/merge_request_templates/`.

## The pull request template

`templates/github/pull_request_template.md` goes in `.github/`. GitHub pre-fills every PR with it. The checklist
repeats the rules a reviewer must confirm, including the last line: if an agent wrote part of the change, a person
has read and understood every line.
