# Adopting guardrails in a repo that already has code

Turning everything on at once in an existing repo produces hundreds of errors, a giant unreviewable pull request,
and a team that switches it all off again. Add one layer per pull request, cheapest first. Each step is useful
alone.

| Step | What | Cost | Needs packages? |
| --- | --- | --- | --- |
| 1 | `AGENTS.md` with the settings block, and the PR template | Minutes. Changes no code | No |
| 2 | Protect the default branch: pull request required | Minutes. A settings change, needs an admin | No |
| 3 | CI that runs the checks the repo **already has**, with a frozen install and read-only permissions | Small | No |
| 4 | Make the CI job a required check on the default branch | Minutes | No |
| 5 | Secret scan in CI, then in a pre-commit hook | Small. May surface old leaks: rotate those keys | Yes (ask) |
| 6 | A `check` script (lint + typecheck + test) and the pre-commit hook | Small | Yes (ask) |
| 7 | Stricter lint rules, one rule per PR | Depends on the code | Maybe |
| 8 | Strict TypeScript flags, one flag per PR | Depends on the code | No |
| 9 | CODEOWNERS for the protected paths | Minutes | No |

## Tightening without a big-bang fix (steps 7 and 8)

For each rule or flag:

1. Turn it on locally and count the errors.
2. **Few errors:** fix them in the same PR as turning it on.
3. **Many errors:** don't sprinkle `eslint-disable` or `@ts-expect-error` over the code. Instead:
   - ESLint: turn the rule on as `"error"` only for new or already-clean folders (a `files:` block in the flat
     config), and widen the list as folders are cleaned. Or use ESLint's bulk suppressions file
     (`eslint --suppress-all`, ESLint 9.24+), which records today's violations in one reviewed file and fails on any
     new one.
   - TypeScript: turn the flag on in a second config (`tsconfig.strict.json` that `extends` the main one and
     `include`s only the clean folders), run both in `typecheck`, and grow the `include` list.
4. The direction only goes one way: a folder that is clean stays clean, and the count never rises. Record the
   count in the PR.

Suggested order for the TypeScript flags, from least to most disruptive: `noFallthroughCasesInSwitch`,
`noImplicitOverride`, `forceConsistentCasingInFileNames`, `noImplicitReturns`, `strict` (if not already on),
`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`.

## What an agent does in an unguarded repo, meanwhile

Until the layers exist, the rules still apply by hand: work on a branch, run whatever checks do exist, add a test
for what you change (propose a test runner if there is none), and say in the report which guardrails the repo is
missing. Don't install the missing guardrails as a side effect of an unrelated task.

## Agreeing it with the team

The settings block in `AGENTS.md` is where the team's choices live, so the conversation is short:

- May the agent create branches, or only people? (`branches`)
- Do commits mention the AI tool? (`attribution`)
- Which paths are off-limits without asking? (`protected`)
- What needs a yes first? (`ask-before`)
- Does the pre-commit hook run the tests, or only lint and types, with tests in CI? (see `templates/hooks.md`)
