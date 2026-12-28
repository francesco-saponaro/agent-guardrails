# Presentation notes prompt

With the skill installed, one line: "Use the agent-guardrails skill to prepare my presentation notes." Use it in the last minutes of a timed exercise. It reads the project and writes notes for the person to read and adjust; it changes no code and commits nothing.

## The prompt

Read README.md (Assumptions, Plan, Decisions, Limits, Next steps), the git log, the tests and package.json, and write my presentation notes as plain text in the chat, not in a file. Keep it to what I can say in five minutes:

1. What I built, in one sentence: what comes in, the rule, what goes out.
2. The demo: the exact commands (pnpm dev, then a curl that sends the fixture), and what the answer shows.
3. How the code is shaped: which file holds the rule, which checks the input, which is the endpoint.
4. Two decisions from the README, each with its reason in one line.
5. How I used AI: tests first, one slice per prompt, I read every diff, the commits are mine.
6. The real test results: run pnpm check and give the test count and the coverage line.
7. Limits and next step, from the README.
8. One line on CI: what runs on every pull request and what main requires.
9. Three questions they are likely to ask about this project, each with a one-line answer.

Only state what the project shows. If a README section is empty, say so instead of inventing it.
