# TypeScript and lint: the strict settings, and why

## TypeScript flags

`"strict": true` turns on the main checks (no implicit `any`, null checks, and more). These extra flags catch bugs
that `strict` lets through. All of them are in `templates/tsconfig.strict.json`.

| Flag | What it catches |
| --- | --- |
| `noUncheckedIndexedAccess` | `list[0]` and `map[key]` may be `undefined`. Without it TypeScript pretends they always exist, and the crash comes at runtime. |
| `exactOptionalPropertyTypes` | `{ name?: string }` means "missing or a string", not "a string or `undefined`". Stops `undefined` being written where a value was expected to be absent. |
| `noImplicitOverride` | A method that replaces a parent's method must say `override`, so renaming the parent method can't silently break the child. |
| `noFallthroughCasesInSwitch` | A `case` that forgets `break` or `return` is an error. |
| `noImplicitReturns` | Every path through a function that returns a value must return one. |
| `forceConsistentCasingInFileNames` | `./User` vs `./user` works on Windows and macOS but fails on Linux CI. |
| `verbatimModuleSyntax` | Type-only imports must say `import type`, so they disappear from the built code and can't cause import cycles at runtime. |
| `isolatedModules` | Every file can be compiled on its own, which is what Vite, esbuild, tsx and Babel do. |

In Expo, keep `"extends": "expo/tsconfig.base"` and put these flags in `compilerOptions` on top.

## Banned shortcuts

| Shortcut | Why it is banned | Do this instead |
| --- | --- | --- |
| `any` | Switches the type checker off for that value and everything it touches. | Name the real type, or use `unknown` and check it (a zod schema, a type guard). |
| `// @ts-ignore`, `// @ts-expect-error` | Hides an error instead of fixing it. | Fix the type. If a library's types are wrong, write a small typed wrapper and say so in the PR. |
| `// eslint-disable…` | Hides a lint error. | Fix the code. If the rule is wrong for the whole repo, propose changing the config in its own PR. |
| `x!` (non-null assertion) | Claims something exists without checking. | Check it (`if (!x) throw …`), or restructure so the type proves it. |
| `as SomeType` on outside data | Claims a shape without checking it. | Parse it with a schema. |

## ESLint

Flat config (`eslint.config.js`) with `typescript-eslint`'s `strict` preset, plus:

| Rule | Why |
| --- | --- |
| `@typescript-eslint/no-explicit-any: "error"` | The `any` ban, enforced. |
| `no-console: "error"` | A forgotten `console.log` can leak tokens or personal data into logs. Write to a logger or to `process.stdout` on purpose. |
| `@typescript-eslint/no-non-null-assertion: "error"` | Part of `strict`; listed so nobody turns it off. |
| `eqeqeq: "error"` | `==` converts types in surprising ways; use `===`. |

Lint runs in three places: in the editor, in the pre-commit hook, and in CI. The agent never edits the config to make
its own code pass.
