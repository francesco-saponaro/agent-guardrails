# Prompt for code that calls an AI model

With the skill installed, one line is enough, naming the job: "Use the agent-guardrails skill to add the AI model setup: the model picks a free slot from a patient's message." Without the skill, paste the prompt below. Check the result against [../../references/llm-in-the-app.md](../../references/llm-in-the-app.md). Why each part is there: [WHY.md](WHY.md), "AI model calls".

The idea behind it: never rely on the model to behave. The rules live outside it, in code and CI, so they hold whichever model is plugged in.

## Before building: look first, then one round of questions

When asked through the skill, first look inside the project, then report what you found in a few lines. Look for:

- AI packages in package.json: @anthropic-ai/sdk, openai, @google/genai, ai (Vercel AI SDK), langchain, or any other model client.
- Where models are called: imports of those packages and calls such as messages.create or chat.completions.create.
- Which models are used: model names in code and config (claude-, gpt-, gemini-, and so on). Flag any that end in "latest" or aren't pinned to an exact version.
- How calls are set up today: where the API key comes from (an env var, never a file), and any existing timeout, retry or check on the answer.
- Existing tests, fixtures and eval sets, and the folder the project already uses for AI code.
- The package manager, from the lockfile.

For example: "Found openai, called in src/lib/summarise.ts with gpt-4o (not a pinned version), no timeout, no retry, answer not checked, no evals." In a new project, say you found nothing and use the defaults below.

Then ask these together, in one message, each with its default, and wait once. Don't ask what the project already answers. "go", "defaults" or Enter means the defaults.

1. Which job or model call should this cover? Default: the call you found, or the job named in the request
2. Keep the existing client and wrap it behind the Model shape? Default: yes, don't replace working code
3. Pin the model you found, moved into one config file? Default: yes, at the exact version it uses today
4. Where do the 20 eval cases come from? Default: real examples from the project's fixtures, tests or data; if there are none, ask me for them, and never invent cases presented as real
5. Pass mark? Default: 90%
6. Folder? Default: the project's existing AI folder; in a new project, src/assistant/ and evals/

In an existing project:

- Wrap, don't rewrite: keep the working call and add the checks, retries and eval around it.
- Eval first: score the model the project uses today before changing anything, and report that score, so any later change is measured against it.
- Use the project's package manager for the eval script (npm run eval, yarn eval, bun run eval).
- Keep the project's names and layout; the folder structure below is the default for a new project.

## The prompt

Add an AI model step for the job I describe. The model only suggests, the code decides: the code works out the allowed answers first and gives them to the model, and keeps the model's answer only if it's one of them, otherwise the result is unknown. If the code can answer on its own, the model isn't asked. Pin the model name in src/assistant/models.ts (exact version, never latest) and check the answer with zod. Use a fake model in the tests. Test a good answer, an answer that isn't JSON, an answer that isn't one of the allowed ones, and a case the code answers without the model.

Then add retries for model calls: a timeout on each call, and retry only timeouts and rate limits, up to 3 times with a longer wait each time. Any other error is thrown straight away, and running out of tries gives unknown. Test it with fake timers.

Finally, add an eval set: 20 real cases with the answer we know is right, including some where the right answer is none, and a test that scores a model against it. The bar is 90%: a fake model with 1 mistake passes, one with 5 mistakes fails. Log both scores, and add a pnpm eval script so CI can run it whenever the model changes.

Ask me before adding an SDK or a real model client. In a new project, use this folder structure; in an existing one, follow its layout:

```
src/assistant/
  models.ts            pinned model names, refuses "latest"
  model.ts             the Model type: question in, text out
  retry.ts             timeout and retries
  <job>.ts             builds the prompt, calls the model, checks the answer
  eval.ts              loads the eval set and scores a model
  *.test.ts            one next to each file above
evals/
  <job>.json           the 20 cases with their right answers
  <job>.eval.test.ts   checks the set, scores the two fakes
```
