# Claude Code: denials the tool enforces

`AGENTS.md` and the skill are instructions: the agent is asked to follow them. `settings.json` is different: Claude
Code itself refuses a denied action, whatever the conversation says.

Copy `settings.json` to `.claude/settings.json` in the repo (shared with the team through git), or merge its lists
into the one that is already there. Rules are checked in the order deny, then ask, then allow.

What it does:

- **deny**: reading or editing real `.env` files (`.env.example` stays readable), force pushes, pushing straight to
  `main`/`master`, commits that skip the hook, `git reset --hard`, `git clean`, `rm -rf`, `sudo`.
- **ask**: every other push, publishing a package, EAS commands, `expo prebuild`, GitHub API calls, and edits to CI,
  lint and TypeScript config.

Know its limits, and keep the other layers:

- Command rules match the start of a command line. A differently spelled command can slip past, so treat this as a
  second layer on top of the hook, CI and the branch ruleset, never as the only one.
- A `Read(...)` denial stops the file-reading tool, not a shell command that prints the file. The rule in
  `AGENTS.md` (don't open real `.env` files) still matters.
- Rule syntax has changed between Claude Code versions. After copying, run `/permissions` in Claude Code and check
  that every rule is listed as you expect.
- With `branches: human` in `AGENTS.md`, also add `"Bash(git switch *)"`, `"Bash(git checkout *)"` and
  `"Bash(git merge *)"` to `deny`.

Other agents have their own equivalents (approval modes and sandboxes in Codex, command allow-lists in Cursor).
The portable guardrails are the ones outside the agent: the hook, CI and the protected branch.
