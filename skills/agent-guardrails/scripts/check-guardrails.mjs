#!/usr/bin/env node
// Looks at a repo and lists which guardrails are in place and which are missing, with how to fix each one.
// No dependencies: plain Node 18+.
//
//   node check-guardrails.mjs [path-to-repo] [--json]
//
// Exit code 0 when nothing is missing (warnings allowed), 1 when something is missing, 2 for a bad path.
// It reads files only: it never runs the repo's code, installs anything or changes a file.
// What it can't see from files: whether the default branch is protected on GitHub. Check that by hand.
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", "coverage", ".expo", "ios", "android", ".next", ".turbo"]);
const CODE_FILE = /\.(ts|tsx|js|jsx|mjs|cjs)$/;

function read(root, path) {
  const full = join(root, path);
  return existsSync(full) && statSync(full).isFile() ? readFileSync(full, "utf8") : undefined;
}

function readJson(root, path) {
  const text = read(root, path);
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function listFiles(root, dir = "", out = []) {
  const full = join(root, dir);
  if (!existsSync(full)) return out;
  for (const entry of readdirSync(full, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) listFiles(root, join(dir, entry.name), out);
    } else if (entry.isFile()) {
      out.push(join(dir, entry.name));
    }
  }
  return out;
}

// True when a workflow's top-level permissions only read: "read-all", or a block where nothing says "write"
function readOnlyPermissions(workflow) {
  const lines = workflow.split(/\r?\n/);
  const at = lines.findIndex((l) => /^permissions:/.test(l));
  if (at === -1) return false;
  const inline = lines[at].replace(/^permissions:\s*/, "").replace(/#.*$/, "").trim();
  if (inline) return inline === "read-all" || (/read/.test(inline) && !/write/.test(inline));
  const block = [];
  for (const l of lines.slice(at + 1)) {
    if (/^\S/.test(l)) break;
    if (l.trim() && !l.trim().startsWith("#")) block.push(l);
  }
  return block.length > 0 && block.every((l) => !/write/.test(l));
}

const ok = (id, title, detail) => ({ id, title, status: "ok", detail });
const missing = (id, title, detail, fix) => ({ id, title, status: "missing", detail, fix });
const warning = (id, title, detail, fix) => ({ id, title, status: "warning", detail, fix });

export function checkRepo(root) {
  const results = [];
  const pkg = readJson(root, "package.json") ?? {};
  const scripts = pkg.scripts ?? {};
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const pkgText = read(root, "package.json") ?? "";
  const files = listFiles(root);
  const workflows = files.filter((f) => /^\.github[\\/]workflows[\\/].+\.ya?ml$/.test(f)).map((f) => read(root, f) ?? "");
  const gitlabCi = read(root, ".gitlab-ci.yml"); // GitLab: one pipeline file at the root
  const ciText = [...workflows, gitlabCi ?? ""].join("\n");
  const hasCi = workflows.length > 0 || gitlabCi !== undefined;

  // 1. Rules for agents
  const agentsFile =
    ["AGENTS.md", "CLAUDE.md", "GEMINI.md", ".github/copilot-instructions.md", ".cursorrules", ".windsurfrules"].find((f) => read(root, f) !== undefined) ??
    files.find((f) => /^\.cursor[\\/]rules[\\/]/.test(f));
  results.push(
    agentsFile
      ? ok("agents-md", "Rules for coding agents", agentsFile)
      : missing("agents-md", "Rules for coding agents", "no AGENTS.md or other agent rules file", "Copy templates/AGENTS.md to the repo root and fill in the settings block."),
  );

  // 2. Exactly one lockfile
  const locks = [
    ["pnpm-lock.yaml", "pnpm"],
    ["package-lock.json", "npm"],
    ["yarn.lock", read(root, ".yarnrc.yml") !== undefined ? "Yarn 2+" : "Yarn 1"],
    ["bun.lock", "Bun"],
    ["bun.lockb", "Bun"],
  ].filter(([file]) => read(root, file) !== undefined);
  if (locks.length === 1) results.push(ok("lockfile", "One lockfile", `${locks[0][1]} (${locks[0][0]})`));
  else if (locks.length === 0)
    results.push(missing("lockfile", "One lockfile", "no lockfile", "Run the install once and commit the lockfile, so every machine installs the same versions."));
  else
    results.push(
      missing("lockfile", "One lockfile", `more than one lockfile: ${locks.map(([f]) => f).join(", ")}`, "Keep the package manager the team uses and delete the other lockfiles."),
    );
  const pm = locks.length === 1 ? locks[0][1] : undefined;

  // 3. Same Node and package manager everywhere
  const nodePinned = read(root, ".nvmrc") ?? read(root, ".node-version") ?? pkg.engines?.node;
  results.push(
    nodePinned
      ? ok("node-version", "Node version pinned", String(nodePinned).trim())
      : warning("node-version", "Node version pinned", "no .nvmrc or engines.node", 'Add .nvmrc (for example "24") and "engines": { "node": ">=24" } in package.json.'),
  );
  if (pm === "pnpm" || pm?.startsWith("Yarn")) {
    results.push(
      pkg.packageManager
        ? ok("package-manager-pinned", "Package manager version pinned", pkg.packageManager)
        : warning("package-manager-pinned", "Package manager version pinned", 'no "packageManager" in package.json', 'Add "packageManager": "<name>@<version>" so CI and every laptop use the same version.'),
    );
  }

  // 4. One command for all the checks
  results.push(
    scripts.check
      ? ok("check-script", "One command runs every check", `check: ${scripts.check}`)
      : missing("check-script", "One command runs every check", 'no "check" script', 'Add "check": "<pm> lint && <pm> typecheck && <pm> test" so agents, hooks and CI run the same thing.'),
  );
  results.push(
    scripts.test && !/no test specified/.test(scripts.test)
      ? ok("test-script", "Tests", `test: ${scripts.test}`)
      : missing("test-script", "Tests", 'no "test" script', "Add a test runner (Vitest for Node and web, Jest with jest-expo for Expo) and a test script."),
  );

  // 5. Pre-commit hook
  const hook = pkg["simple-git-hooks"]?.["pre-commit"]
    ? `simple-git-hooks: ${pkg["simple-git-hooks"]["pre-commit"]}`
    : read(root, ".husky/pre-commit") !== undefined
      ? "husky"
      : read(root, "lefthook.yml") !== undefined || read(root, "lefthook.yaml") !== undefined
        ? "lefthook"
        : read(root, ".pre-commit-config.yaml") !== undefined
          ? "pre-commit"
          : undefined;
  results.push(
    hook
      ? ok("pre-commit", "Pre-commit hook", hook)
      : missing("pre-commit", "Pre-commit hook", "no pre-commit hook", "See templates/hooks.md: simple-git-hooks running the secret scan and the check script."),
  );

  // 6. Secret scan
  const scanner = ["secretlint", "gitleaks", "trufflehog"].find((s) => pkgText.includes(s) || ciText.includes(s));
  results.push(
    scanner
      ? ok("secret-scan", "Secret scan", scanner)
      : missing("secret-scan", "Secret scan", "no secret scanner", "Add secretlint (templates/hooks.md) and run it in the hook and in CI."),
  );

  // 7. .env never committed
  const gitignore = read(root, ".gitignore") ?? "";
  results.push(
    /^\.env/m.test(gitignore)
      ? ok("gitignore-env", ".env files ignored", ".gitignore covers .env")
      : missing("gitignore-env", ".env files ignored", ".env is not in .gitignore", "Add .env and .env.* (with !.env.example) to .gitignore."),
  );

  // 8. CI (GitHub Actions or GitLab CI)
  const prCi = workflows.some((w) => /pull_request/.test(w)) || gitlabCi !== undefined;
  const ciWhere = [workflows.length ? `${workflows.length} GitHub workflow file(s)` : "", gitlabCi !== undefined ? ".gitlab-ci.yml" : ""].filter(Boolean).join(" + ");
  results.push(
    prCi
      ? ok("ci", "CI on pull requests", ciWhere)
      : missing(
          "ci",
          "CI on pull requests",
          "no CI runs on pull or merge requests",
          "Copy templates/github/ci.yml (or ci-full.yml, or templates/expo/ci.yml) to .github/workflows/, or templates/gitlab/gitlab-ci.yml to .gitlab-ci.yml.",
        ),
  );
  results.push(
    /npm ci|--frozen-lockfile|--immutable/.test(ciText)
      ? ok("ci-frozen-install", "CI installs exactly the lockfile", "frozen install found")
      : missing("ci-frozen-install", "CI installs exactly the lockfile", "no frozen install in CI", "Use pnpm install --frozen-lockfile, npm ci, or yarn install --immutable."),
  );
  // A GitHub-only setting: on GitLab the job token's access is set in the project's settings instead
  if (workflows.length > 0 || gitlabCi === undefined) {
    results.push(
      workflows.length > 0 && workflows.every(readOnlyPermissions)
        ? ok("ci-permissions", "CI can only read the repo", "contents: read")
        : missing("ci-permissions", "CI can only read the repo", "a workflow has no read-only permissions block", "Add `permissions: contents: read` at the top of every workflow that only checks code."),
    );
  }
  if (hasCi) {
    // Known vulnerabilities in dependencies, images or code: a stage of the ideal pipeline (references/ci-pipeline.md)
    const securityScan =
      /\b(?:npm|pnpm|yarn)(?: npm)? audit\b|dependency-review-action|semgrep|codeql|trivy|grype|osv-scanner|snyk|Jobs\/(?:SAST|Dependency-Scanning|Container-Scanning)|Security\/SAST/i.exec(ciText);
    results.push(
      securityScan
        ? ok("ci-security", "CI scans for known vulnerabilities", securityScan[0])
        : warning(
            "ci-security",
            "CI scans for known vulnerabilities",
            "no dependency or code security scan in CI",
            "Add a security job: `pnpm audit --audit-level=high` (or npm/yarn), GitHub's dependency-review action on pull requests, Semgrep for code, Trivy for container images. See templates/github/ci-full.yml.",
          ),
    );
    // Settings that turn a red job green without anyone looking
    const hidden = [...new Set((ciText.match(/continue-on-error:\s*true|allow_failure:\s*true|\|\|\s*(?:true|exit 0)\b/g) ?? []).map((m) => m.replace(/\s+/g, " ")))];
    results.push(
      hidden.length === 0
        ? ok("ci-no-hidden-failures", "CI failures can't be hidden", "no continue-on-error / allow_failure / || true")
        : warning(
            "ci-no-hidden-failures",
            "CI failures can't be hidden",
            `found: ${hidden.join(", ")}`,
            "A job that can fail without turning the pipeline red is a check nobody looks at. Fix the cause, or delete the job if it isn't needed.",
          ),
    );
  }

  // 9. Pull request template
  const prTemplate = [".github/pull_request_template.md", ".github/PULL_REQUEST_TEMPLATE.md", "pull_request_template.md"].find((f) => read(root, f) !== undefined);
  results.push(
    prTemplate
      ? ok("pr-template", "Pull request checklist", prTemplate)
      : missing("pr-template", "Pull request checklist", "no PR template", "Copy templates/github/pull_request_template.md to .github/."),
  );

  // 10. TypeScript strict
  const tsconfigs = files.filter((f) => /(^|[\\/])tsconfig[^\\/]*\.json$/.test(f)).map((f) => read(root, f) ?? "");
  if (tsconfigs.length === 0) {
    results.push(
      warning(
        "ts-strict",
        "Strict TypeScript",
        "no tsconfig.json: a JavaScript-only repo",
        'Fine for a small script. For an app, type-check the JavaScript ("checkJs": true) or move to TypeScript with templates/tsconfig.strict.json.',
      ),
    );
  } else {
    const all = tsconfigs.join("\n");
    const strict = /"strict"\s*:\s*true/.test(all);
    const indexed = /"noUncheckedIndexedAccess"\s*:\s*true/.test(all);
    results.push(
      strict && indexed
        ? ok("ts-strict", "Strict TypeScript", "strict + noUncheckedIndexedAccess")
        : strict
          ? warning("ts-strict", "Strict TypeScript", "strict, but not the extra flags", "Add noUncheckedIndexedAccess and the other flags in templates/tsconfig.strict.json.")
          : missing("ts-strict", "Strict TypeScript", '"strict": true not found', "Turn on strict and the flags in templates/tsconfig.strict.json."),
    );
  }

  // 11. Lint
  const eslintFile = files.find((f) => /^(eslint\.config\.(js|mjs|cjs|ts)|\.eslintrc(\.(js|cjs|json|yml|yaml))?)$/.test(f));
  if (!eslintFile) {
    results.push(missing("eslint", "Lint", "no ESLint config", "Copy templates/eslint.config.js (or templates/expo/eslint.config.js)."));
  } else {
    const text = read(root, eslintFile) ?? "";
    results.push(
      /no-explicit-any|configs\.strict/.test(text)
        ? ok("eslint", "Lint bans `any`", eslintFile)
        : warning("eslint", "Lint bans `any`", `${eslintFile} doesn't ban any`, 'Add "@typescript-eslint/no-explicit-any": "error".'),
    );
  }

  // 12. Shortcuts that switch checks off, in the code itself
  // `any` as a type, not the English word: "x as any;" counts, "as any other" in a comment does not
  const shortcut = /(:\s*any\b(?!\s+[a-z])|\bas\s+any\b(?!\s+[a-z])|<any>|@ts-ignore|@ts-expect-error|eslint-disable)/g;
  const found = [];
  for (const f of files.filter((f) => CODE_FILE.test(f) && !/check-guardrails/.test(f))) {
    const n = (read(root, f) ?? "").match(shortcut)?.length ?? 0;
    if (n) found.push([relative(root, join(root, f)), n]);
  }
  const total = found.reduce((sum, [, n]) => sum + n, 0);
  results.push(
    total === 0
      ? ok("shortcuts", "No checks switched off in code", "no any / ts-ignore / eslint-disable")
      : warning(
          "shortcuts",
          "No checks switched off in code",
          `${total} found: ${found
            .slice(0, 5)
            .map(([f, n]) => `${f} (${n})`)
            .join(", ")}${found.length > 5 ? ", …" : ""}`,
          "Fix each one: name the real type or check with a schema; fix the lint error instead of disabling the rule.",
        ),
  );

  // 13. Tests left focused or skipped
  const focused = /\b(it|test|describe)\.(only|skip)\s*\(/g;
  const focusedFound = [];
  for (const f of files.filter((f) => CODE_FILE.test(f) && /(\.(test|spec)\.|__tests__)/.test(f) && !/check-guardrails/.test(f))) {
    const n = (read(root, f) ?? "").match(focused)?.length ?? 0;
    if (n) focusedFound.push([f, n]);
  }
  const focusedTotal = focusedFound.reduce((sum, [, n]) => sum + n, 0);
  results.push(
    focusedTotal === 0
      ? ok("focused-tests", "No tests skipped or run alone", "no .only / .skip")
      : warning(
          "focused-tests",
          "No tests skipped or run alone",
          `${focusedTotal} found: ${focusedFound
            .slice(0, 5)
            .map(([f, n]) => `${f} (${n})`)
            .join(", ")}`,
          "Remove .only (the other tests silently stop running) and fix or delete what .skip hides.",
        ),
  );

  // 14. Variables that are built into the browser or app bundle must not be secrets
  if (deps.expo || deps.vite || deps.next) {
    const publicSecret = /\b(EXPO_PUBLIC|VITE|NEXT_PUBLIC)_[A-Z0-9_]*(SECRET|PRIVATE|PASSWORD)[A-Z0-9_]*/g;
    const leaks = new Set();
    for (const f of files.filter((f) => /(^|[\\/])\.env|app\.(json|config\.(js|ts))$|eas\.json$/.test(f) || CODE_FILE.test(f))) {
      for (const m of (read(root, f) ?? "").match(publicSecret) ?? []) leaks.add(m);
    }
    results.push(
      leaks.size === 0
        ? ok("public-secrets", "No secrets in public variables", "no EXPO_PUBLIC_ / VITE_ / NEXT_PUBLIC_ name looks secret")
        : warning(
            "public-secrets",
            "No secrets in public variables",
            [...leaks].join(", "),
            "These values are built into the bundle and anyone can read them. Keep the secret on a server and have the app call the server.",
          ),
    );
  }

  // 15. Apps that call a language model: the model name must be an exact version, not a moving alias
  const llmSdk = /"(@anthropic-ai\/sdk|openai|ai|@ai-sdk\/[\w-]+|@google\/(generative-ai|genai)|@mistralai\/mistralai|groq-sdk|cohere-ai|langchain|@langchain\/[\w-]+|ollama)"\s*:/;
  const callsModel = files.filter((f) => /(^|[\\/])package\.json$/.test(f)).some((f) => llmSdk.test(read(root, f) ?? ""));
  if (callsModel) {
    // A quoted model name ending in "latest": it points at a different model the day the provider moves it
    const floating = /["'`]((?:claude|gpt|chatgpt|o\d|gemini|mistral|codestral|pixtral|llama|command|deepseek|grok)[\w.-]*-latest)["'`]/g;
    const names = new Set();
    const where = new Set();
    for (const f of files.filter((f) => CODE_FILE.test(f) && !/check-guardrails/.test(f))) {
      for (const m of (read(root, f) ?? "").matchAll(floating)) {
        names.add(m[1]);
        where.add(f);
      }
    }
    results.push(
      names.size === 0
        ? ok("llm-model-pinned", "Model version is pinned", 'no "…-latest" model name in the code')
        : warning(
            "llm-model-pinned",
            "Model version is pinned",
            `${[...names].join(", ")} in ${[...where].slice(0, 5).join(", ")}${where.size > 5 ? ", …" : ""}`,
            "Name an exact model version, in one config value, and change it on purpose after running your test cases against the new one (references/llm-in-the-app.md).",
          ),
    );
  }

  // 16. Expo apps
  if (deps.expo) {
    results.push(
      /expo-doctor/.test(ciText)
        ? ok("expo-doctor", "expo-doctor in CI", "found")
        : warning("expo-doctor", "expo-doctor in CI", "not run in CI", "Add a step running expo-doctor (templates/expo/ci.yml)."),
    );
  }

  return results;
}

function main() {
  const args = process.argv.slice(2);
  const json = args.includes("--json");
  const root = args.find((a) => !a.startsWith("--")) ?? process.cwd();
  if (!existsSync(root)) {
    process.stderr.write(`No such folder: ${root}\n`);
    process.exit(2);
  }
  const results = checkRepo(root);
  const count = (s) => results.filter((r) => r.status === s).length;
  if (json) {
    process.stdout.write(`${JSON.stringify({ root, ok: count("ok"), missing: count("missing"), warnings: count("warning"), results }, null, 2)}\n`);
    process.exit(count("missing") > 0 ? 1 : 0);
  }
  const mark = { ok: "✓", missing: "✗", warning: "!" };
  process.stdout.write(`Guardrails in ${root}\n\n`);
  for (const r of results) {
    process.stdout.write(`${mark[r.status]} ${r.title}: ${r.detail}\n`);
    if (r.status !== "ok" && r.fix) process.stdout.write(`    fix: ${r.fix}\n`);
  }
  process.stdout.write(`\n${count("ok")} in place, ${count("missing")} missing, ${count("warning")} to look at\n`);
  process.stdout.write("Not visible from files: is the default branch protected (pull request + passing checks required)?\n");
  process.exit(count("missing") > 0 ? 1 : 0);
}

// Run only when started directly (also through a symlink), not when imported by the tests
const startedAs = process.argv[1] && existsSync(process.argv[1]) ? pathToFileURL(realpathSync(process.argv[1])).href : "";
if (import.meta.url === startedAs) main();
