# GitHub Actions pipeline prompts

One section per layer. With the skill installed, one line is enough: "Use the agent-guardrails skill to add the CI pipeline, layers 1 to 3" (or "layer 1", or "all layers"). The agent sends itself the sections in order, one layer at a time, and stops after each so you can read the diff. Without the skill, paste the sections yourself. Check the result against [../github/ci-full.yml](../github/ci-full.yml). Why each part is there: [WHY.md](WHY.md), "GitHub Actions pipeline".

After layer 1 has run once, protect main: Settings > Rules > Rulesets, a branch ruleset on the default branch, Active, pull request required, ci-ok as the required check, force pushes blocked.

## Before each group: one round of questions

When asked through the skill, split the requested layers into the groups below. Before starting a group, ask its questions together, in one message, each with its default, then wait once. Look at the repo first and don't ask what it already answers (say what you found instead, for example "no web/ folder, so API only"). If the person says "go", "defaults" or presses Enter, use the defaults. Never ask one question at a time, and skip groups that weren't requested.

**Layers 1 and 2, checks, tests and coverage**
1. Package manager? Default: the one the lockfile shows (pnpm-lock.yaml: pnpm; package-lock.json: npm; yarn.lock: Yarn; bun.lock: Bun). The layers below are written for pnpm: with another manager, swap every pnpm command for its equivalent (npm ci and npm run <script>, yarn install --frozen-lockfile or --immutable, bun install --frozen-lockfile), set up that manager in the setup action instead of pnpm/action-setup, and cache with its lockfile. Never add a second lockfile.
2. Node version for CI? Default: the same as package.json engines or the local one (24)
3. Keep the repo check (lockfile committed, no .env, README has Limits)? Default: yes
4. Coverage table in the run summary, and the reports saved on the run? Default: yes

**Layer 3, database and secrets**
1. Does the project use a database? Default: what the repo shows (a schema or a DB package means yes)
2. Integration tests against a real Postgres in CI? Default: yes only if it uses a database; with no database, skip them and note it in Limits
3. Add the throwaway secret-demo job in the staging environment? Default: yes. Remind me to create the staging environment and its DEMO_TOKEN secret

**Layer 4, areas**
1. Which areas exist? Default: what the repo shows (src/ is the API, web/ is the web app)
2. With no web/ folder: API only, no web.yml? Default: yes

**Layer 5, security**
1. Secret scan, CodeQL, pnpm audit at high, and a scan of the base image? Default: all four
2. Base image to scan? Default: the one in the Dockerfile, or node:24-alpine
3. Base-image scan report only, or fail on HIGH and CRITICAL? Default: report only for now

**Layers 6 and 7, image and deploys**
1. Registry for the image? Default: GitHub's (GHCR)
2. Image scan: fail on fixable HIGH or CRITICAL? Default: yes. If it fails on the base image, upgrade its packages or remove tools the app doesn't use; never weaken the scan
3. Deploy targets? Default: a preview per pull request, staging after a merge, production after a required reviewer approves
4. A real hosting platform, or stand-in scripts that only print? Default: stand-in scripts
5. Remind me to create the staging and production environments (production with required reviewers) before pushing? Default: yes

## Layer 1: fast checks, tests, the gate

Add a GitHub Actions setup action in .github/actions/setup: pnpm from packageManager, Node 24 with the pnpm cache, and a frozen-lockfile install. Let me pass a folder, default the root. Use the current major versions of the actions.

Then add the CI workflow in .github/workflows/ci.yml, using the setup action. It runs on pull requests and on main, cancels older runs on the same branch (not on main), and the token is read-only. First, side by side: pnpm lint, pnpm typecheck, and a quick repo check (lockfile there, no .env, README has a Limits section). If they pass, run the tests: mark failures on the PR and save a junit report, even when tests fail.

Add a ci-ok job at the end: it always runs, needs every job, and fails if any failed or was cancelled. It's the only check main will require.

## Layer 2: coverage

In the tests job, add coverage: show the coverage table in the run summary, and upload the cobertura report together with the junit one.

## Layer 3: integration tests against a real Postgres

Add integration tests against a real Postgres: a test:integration script, one test that writes and reads a row through DATABASE_URL, and an integration-tests job after the checks with a postgres:17-alpine service, health-checked, with DATABASE_URL pointing at it. Add it to ci-ok. (pg is approved for this layer.)

## Layer 4: one workflow per area

Split CI by area, like a monorepo. Move the unit and integration test jobs into a reusable workflow, .github/workflows/api.yml. Add .github/workflows/web.yml for web/: lint, typecheck with tsc -b, and a build that uploads web/dist.

Then, in ci.yml, add a changes job that compares the PR with main and says whether src/ (or package.json, the lockfile) or web/ changed; on main both are true. Add api and webapp jobs that call the two workflows only when their area changed. Update ci-ok: a skipped area counts as passed.

## Layer 5: security

Add security jobs: a Trivy secret scan beside the checks that fails on a find, CodeQL for TypeScript, a vuln-third-party-images job scanning node:24-alpine for HIGH and CRITICAL (report only for now), and pnpm audit at high. Pin trivy-action to a release (at work, pin the commit SHA), give CodeQL security-events write for its job only, and add them all to ci-ok.

## Layer 6: build once, scan, push

Add a two-stage Dockerfile: build with tsc, then run with production dependencies only, as the node user, starting dist/src/server.js. And a .dockerignore.

Then, in CI, build the image once, tagged ghcr.io/<repo>:<commit SHA>, after the tests and the scans; it still runs when an area was skipped, never after a failure. Scan it with Trivy, failing on fixable HIGH or CRITICAL, and only then push it to GHCR with the run's token. packages: write for that job only; add it to ci-ok.

## Layer 7: preview, staging, production

Add stand-in scripts in scripts/: deploy.sh, teardown.sh and smoke.sh. They only print what they'd do.

Then add a preview per pull request after the image build, in an environment named pr-<number>. On main: deploy-staging, then deploy-production with the same image, each running the smoke test, each with a concurrency group so two deploys never overlap. And a preview-cleanup workflow that tears the preview down when the PR closes. Create the staging and production environments in Settings first; production gets required reviewers.
