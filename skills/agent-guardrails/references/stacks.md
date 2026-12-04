# Stacks: package managers, Node and Expo

## Package managers side by side

Use the one the lockfile says. Never run a second package manager in the same repo: two lockfiles disagree, and
CI installs something different from your laptop.

Bun follows the same pattern: `bun install --frozen-lockfile`, `bun add <pkg>`, `bun run <script>`, `bunx <pkg>`,
and a `minimumReleaseAge` setting in `bunfig.toml`.

| Task | pnpm | npm | Yarn 2+ (Berry) | Yarn 1 (Classic) |
| --- | --- | --- | --- | --- |
| Install exactly the lockfile (CI) | `pnpm install --frozen-lockfile` | `npm ci` | `yarn install --immutable` | `yarn install --frozen-lockfile` |
| Add a package (after asking) | `pnpm add <pkg>` | `npm install <pkg>` | `yarn add <pkg>` | `yarn add <pkg>` |
| Add a dev package | `pnpm add -D <pkg>` | `npm install -D <pkg>` | `yarn add -D <pkg>` | `yarn add -D <pkg>` |
| Run a script | `pnpm <script>` | `npm run <script>` | `yarn <script>` | `yarn <script>` |
| Run a package's CLI once | `pnpm dlx <pkg>` | `npx <pkg>` | `yarn dlx <pkg>` | `npx <pkg>` |
| Why is this installed? | `pnpm why <pkg>` | `npm explain <pkg>` | `yarn why <pkg>` | `yarn why <pkg>` |
| Workspaces (monorepo) | `pnpm-workspace.yaml`, `pnpm --filter <pkg>` | `"workspaces"` in package.json, `-w <pkg>` | `"workspaces"`, `yarn workspace <pkg>` | `"workspaces"`, `yarn workspace <pkg>` |
| Block install scripts of dependencies | on by default (pnpm 10+); approve with `pnpm approve-builds` | `ignore-scripts=true` in `.npmrc` | `enableScripts: false` in `.yarnrc.yml` | `--ignore-scripts` |
| Wait before installing brand-new versions | `minimumReleaseAge` (pnpm 10.16+; on by default, 1 day, in pnpm 11) | `min-release-age` in `.npmrc` (recent npm) | `npmMinimalAgeGate` (Yarn 4.10+) | not available |

Pin the versions so every machine matches:

- `"packageManager": "pnpm@<version>"` in `package.json` (Corepack and `pnpm/action-setup` read it)
- `"engines": { "node": ">=<major>" }` in `package.json`, and the same major in `.nvmrc` and in CI

## Node and React web

- **Scripts to have:** `lint`, `typecheck` (`tsc --noEmit`, or `-r typecheck` in a monorepo), `test`, `secrets`, and
  `check` that runs lint, typecheck and test in that order. Agents and hooks call `check`; nobody needs to remember
  the list.
- **Module system:** keep what the repo has. For new Node code prefer ESM (`"type": "module"`,
  `"module": "NodeNext"`; relative imports keep the `.js` extension). Apps built by a bundler (Vite, Next, Metro)
  use `"moduleResolution": "bundler"`. The strict template sets no module options for this reason: `extends` it.
- **JavaScript-only repos:** every rule still applies except the TypeScript flags. Get most of the benefit with
  `"checkJs": true` and JSDoc types, and propose TypeScript as its own change.
- **Monorepos:** one lockfile, one hook and one CI workflow at the root; each package has its own `typecheck` and
  `test`; the root `check` runs them all.
- **Web apps (Vite):** reach the API through Vite's dev proxy on the same address, so the API never needs CORS
  opened. Only variables prefixed `VITE_` reach the browser, and anything there is public.

## React Native / Expo

Expo apps differ in ways that matter to an agent:

| Topic | What to do in an Expo app |
| --- | --- |
| Adding packages | Propose `npx expo install <pkg>` (it picks the version that matches the Expo SDK). Still ask first. |
| Health check | `npx expo-doctor` finds version mismatches and config problems. Run it in CI. |
| TypeScript | `tsconfig.json` extends `expo/tsconfig.base`; add the strict flags on top (`templates/expo/tsconfig.json`). Typecheck with `tsc --noEmit`. `exactOptionalPropertyTypes` is left out of the Expo template: many React Native libraries' types don't pass it yet. |
| Lint | `npx expo lint` sets up ESLint with `eslint-config-expo` (flat config from SDK 53). Turn on the strict rules by name (`templates/expo/eslint.config.js`): Expo's config already registers the TypeScript plugin, so adding typescript-eslint's preset too would clash. |
| Tests | Jest with the `jest-expo` preset and `@testing-library/react-native`. Vitest is not the default here: Metro and native modules expect Jest. |
| Public values | `EXPO_PUBLIC_*` variables are inlined into the JavaScript bundle. Anyone can read them from the app. Never a secret. Secrets live on your server; the app asks the server. |
| Secrets for builds | EAS secrets / environment variables on expo.dev, never in `app.json`, `eas.json` or the repo. |
| Native folders | If `ios/` and `android/` are generated (Continuous Native Generation), don't edit them: change `app.json`/`app.config.ts` or a config plugin. Never run `npx expo prebuild --clean` without asking: it deletes manual native changes. |
| Things that reach real users | `eas build` for store profiles, `eas submit`, `eas update` (over-the-air update to installed apps), bumping `version`, `buildNumber` or `versionCode`. Always ask first. An OTA update reaches users' phones within minutes. |
| Store rules | Don't add permissions (camera, location, tracking) or change their explanation texts without asking: the stores review them. |

Typical `package.json` scripts for an Expo app:

```json
{
  "scripts": {
    "lint": "expo lint",
    "typecheck": "tsc --noEmit",
    "test": "jest",
    "doctor": "npx expo-doctor",
    "secrets": "secretlint \"**/*\"",
    "check": "npm run lint && npm run typecheck && npm run test"
  }
}
```

Replace `npm run` with `pnpm` or `yarn` to match the lockfile.
