// Tests for check-guardrails.mjs. Run with: node --test scripts/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkRepo } from "./check-guardrails.mjs";

// Build a throwaway repo from a { "path": "content" } map
function repo(files) {
  const root = mkdtempSync(join(tmpdir(), "guardrails-"));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    writeFileSync(join(root, path), typeof content === "string" ? content : JSON.stringify(content, null, 2));
  }
  return root;
}

const byId = (results) => Object.fromEntries(results.map((r) => [r.id, r]));

const goodPnpmRepo = () =>
  repo({
    "AGENTS.md": "# Rules for coding agents",
    "pnpm-lock.yaml": "lockfileVersion: '9.0'",
    ".nvmrc": "24",
    "package.json": {
      packageManager: "pnpm@10.28.0",
      engines: { node: ">=24" },
      scripts: { check: "pnpm lint && pnpm typecheck && pnpm test", test: "vitest run", secrets: 'secretlint "**/*"', prepare: "simple-git-hooks" },
      "simple-git-hooks": { "pre-commit": "pnpm secrets && pnpm check" },
      devDependencies: { secretlint: "^14.0.0", "simple-git-hooks": "^2.0.0" },
    },
    ".github/workflows/ci.yml": "on: pull_request\npermissions:\n  contents: read\njobs:\n  check:\n    steps:\n      - run: pnpm install --frozen-lockfile\n      - run: pnpm check\n",
    ".github/pull_request_template.md": "## Review checklist",
    "tsconfig.json": '{ "compilerOptions": { "strict": true, "noUncheckedIndexedAccess": true } }',
    "eslint.config.js": 'rules: { "@typescript-eslint/no-explicit-any": "error" }',
    ".gitignore": "node_modules\n.env\n",
    "src/index.ts": "export const x: number = 1;\n",
  });

test("a repo with every guardrail passes every check", () => {
  const results = checkRepo(goodPnpmRepo());
  const failed = results.filter((r) => r.status === "missing");
  assert.deepEqual(failed, []);
});

test("an empty folder is missing the important guardrails, each with a fix", () => {
  const results = byId(checkRepo(repo({ "README.md": "hi" })));
  for (const id of ["agents-md", "lockfile", "ci", "pr-template", "pre-commit", "secret-scan"]) {
    assert.equal(results[id]?.status, "missing", id);
    assert.ok(results[id]?.fix, `${id} says how to fix it`);
  }
});

test("finds the package manager from the lockfile, including npm and yarn", () => {
  assert.match(byId(checkRepo(repo({ "package-lock.json": "{}" }))).lockfile.detail, /npm/);
  assert.match(byId(checkRepo(repo({ "yarn.lock": "", ".yarnrc.yml": "" }))).lockfile.detail, /Yarn 2\+/);
  assert.match(byId(checkRepo(repo({ "yarn.lock": "" }))).lockfile.detail, /Yarn 1/);
});

test("two lockfiles is a problem: two package managers disagree", () => {
  const r = byId(checkRepo(repo({ "package-lock.json": "{}", "pnpm-lock.yaml": "" })));
  assert.equal(r.lockfile.status, "missing");
  assert.match(r.lockfile.detail, /more than one lockfile/);
});

test("CI that installs without the lockfile, or with write permissions, is flagged", () => {
  const root = repo({ ".github/workflows/ci.yml": "on: pull_request\njobs:\n  check:\n    steps:\n      - run: npm install\n" });
  const r = byId(checkRepo(root));
  assert.equal(r["ci-frozen-install"].status, "missing");
  assert.equal(r["ci-permissions"].status, "missing");
});

test("counts the shortcuts that switch checks off, and ignores node_modules", () => {
  const root = repo({
    "src/a.ts": "const a: any = 1; // @ts-ignore\n",
    "src/b.tsx": "// eslint-disable-next-line\nexport const b = 2;\n",
    "node_modules/x/index.ts": "const z: any = 1;\n",
  });
  const r = byId(checkRepo(root));
  assert.equal(r.shortcuts.status, "warning");
  assert.match(r.shortcuts.detail, /3 /);
});

test("Expo: warns when an EXPO_PUBLIC_ variable looks like a secret", () => {
  const root = repo({
    "package.json": { dependencies: { expo: "~54.0.0" } },
    ".env.example": "EXPO_PUBLIC_API_URL=\nEXPO_PUBLIC_STRIPE_SECRET_KEY=\n",
  });
  const r = byId(checkRepo(root));
  assert.equal(r["public-secrets"].status, "warning");
  assert.match(r["public-secrets"].detail, /EXPO_PUBLIC_STRIPE_SECRET_KEY/);
});

test("Expo checks are skipped for a repo that isn't an Expo app", () => {
  const r = byId(checkRepo(goodPnpmRepo()));
  assert.equal(r["expo-doctor"], undefined);
});

test("plain English in comments is not mistaken for `any`", () => {
  const root = repo({ "src/c.ts": "// it goes through the same checks as any other upload\n// Note: any value is fine here\nexport const c = 1;\n" });
  assert.equal(byId(checkRepo(root)).shortcuts.status, "ok");
});

test("a .only or .skip left in a test file is flagged", () => {
  const root = repo({ "src/a.test.ts": 'it.only("x", () => {});\ndescribe.skip("y", () => {});\n', "src/b.ts": "export const skip = 1;\n" });
  const r = byId(checkRepo(root));
  assert.equal(r["focused-tests"].status, "warning");
  assert.match(r["focused-tests"].detail, /2 /);
});

test("rules files of other agents count: Copilot, Cursor, Gemini", () => {
  assert.equal(byId(checkRepo(repo({ ".github/copilot-instructions.md": "rules" })))["agents-md"].status, "ok");
  assert.equal(byId(checkRepo(repo({ ".cursor/rules/main.mdc": "rules" })))["agents-md"].status, "ok");
  assert.equal(byId(checkRepo(repo({ "GEMINI.md": "rules" })))["agents-md"].status, "ok");
});

test("read-only CI permissions are recognised in every spelling", () => {
  for (const block of ["permissions: read-all", "permissions: { contents: read }", "permissions:\n  # why\n  contents: read"]) {
    const root = repo({ ".github/workflows/ci.yml": `on: pull_request\n${block}\njobs: {}\n` });
    assert.equal(byId(checkRepo(root))["ci-permissions"].status, "ok", block);
  }
  const bad = repo({ ".github/workflows/ci.yml": "on: pull_request\npermissions: write-all\njobs: {}\n" });
  assert.equal(byId(checkRepo(bad))["ci-permissions"].status, "missing");
});

test("the pre-commit framework and a hook that skips nothing are recognised", () => {
  assert.equal(byId(checkRepo(repo({ ".pre-commit-config.yaml": "repos: []" })))["pre-commit"].status, "ok");
});

test("a JavaScript-only repo is not told off for having no tsconfig", () => {
  const r = byId(checkRepo(repo({ "package.json": { scripts: { test: "node --test" } }, "src/a.js": "export const a = 1;\n" })));
  assert.equal(r["ts-strict"].status, "warning");
  assert.match(r["ts-strict"].detail, /JavaScript/);
});

test("a hand-rolled secret in a public Vite or Next variable is flagged like Expo's", () => {
  const root = repo({ "package.json": { dependencies: { vite: "^8.0.0" } }, ".env.example": "VITE_API_URL=\nVITE_PRIVATE_TOKEN=\nNEXT_PUBLIC_OK=\n" });
  const r = byId(checkRepo(root));
  assert.equal(r["public-secrets"].status, "warning");
  assert.match(r["public-secrets"].detail, /VITE_PRIVATE_TOKEN/);
});
