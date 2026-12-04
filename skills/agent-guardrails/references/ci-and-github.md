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

`prepare` runs after every install, so the hook is installed on every clone without anyone remembering. Husky or
Lefthook do the same job; keep whichever the repo already has.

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

## The pull request template

`templates/github/pull_request_template.md` goes in `.github/`. GitHub pre-fills every PR with it. The checklist
repeats the rules a reviewer must confirm, including the last line: if an agent wrote part of the change, a person
has read and understood every line.
