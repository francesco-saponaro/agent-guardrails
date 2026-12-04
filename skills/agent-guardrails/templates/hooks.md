# Pre-commit hook and secret scan: setup

Packages (ask first): `simple-git-hooks`, `secretlint`, `@secretlint/secretlint-rule-preset-recommend`, all as dev
dependencies.

## package.json

Add to `"scripts"` and add the `"simple-git-hooks"` block (use `npm run` or `yarn` in place of `pnpm` to match the
lockfile):

```json
{
  "scripts": {
    "check": "pnpm lint && pnpm typecheck && pnpm test",
    "secrets": "secretlint \"**/*\"",
    "prepare": "simple-git-hooks"
  },
  "simple-git-hooks": {
    "pre-commit": "pnpm secrets && pnpm check"
  }
}
```

Yarn 2+ doesn't run `prepare` on install: name the script `postinstall` instead. For a slow test suite, a team may
choose a faster hook and leave the tests to `pre-push` and CI:

```json
{ "simple-git-hooks": { "pre-commit": "pnpm secrets && pnpm lint && pnpm typecheck", "pre-push": "pnpm test" } }
```

Then run the install once (`prepare` installs the hook). After changing the hook command later, run
`npx simple-git-hooks` again so git picks it up.

pnpm 10+ blocks dependencies' install scripts. If it lists `simple-git-hooks` as blocked, that's fine: the hook is
installed by this repo's own `prepare` script, not by the package.

## Secret scan

Copy `secretlintrc.json` to `.secretlintrc.json` in the repo root. Add a `.secretlintignore` (same format as
`.gitignore`) for folders that must not be scanned:

```
node_modules
dist
build
coverage
```

## .gitignore

Make sure these are in `.gitignore`:

```
node_modules
.env
.env.*
!.env.example
```

## Node version

Create `.nvmrc` with the major version (for example `24`), and set the same in `package.json`:

```json
{ "engines": { "node": ">=24" }, "packageManager": "pnpm@<version>" }
```
