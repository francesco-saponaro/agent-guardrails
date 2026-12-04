## What and why

<!-- What this change does, in one or two sentences, and which part of the spec or issue it belongs to. -->

## Review checklist

- [ ] The tests for this change were written first, and I saw them fail before the code made them pass
- [ ] No test was deleted, skipped or loosened to make it pass
- [ ] The `check` and `secrets` scripts pass locally, and CI is green
- [ ] Every input from outside (request bodies, query parameters, files, env variables) is checked by a zod schema
- [ ] No protected path was changed (see the settings in `AGENTS.md`), or this PR explains why
- [ ] Nothing here reaches real users (deploy, release, OTA update) without the agreed approval
- [ ] No `any`, `@ts-ignore` or `eslint-disable` was added
- [ ] No secrets, and no `.env` files
- [ ] Any new dependency is explained here
- [ ] The README and spec still match what the code does
- [ ] If a coding agent wrote part of this, I have read and understood every line, and it follows `AGENTS.md`
