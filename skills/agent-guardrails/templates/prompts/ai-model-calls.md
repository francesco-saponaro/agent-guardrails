# Prompt for code that calls an AI model

With the skill installed, one line is enough, naming the job: "Use the agent-guardrails skill to add the AI model setup: the model picks a free slot from a patient's message." Without the skill, paste the prompt below. Check the result against [../../references/llm-in-the-app.md](../../references/llm-in-the-app.md). Why each part is there: [WHY.md](WHY.md), "AI model calls".

The idea behind it: never rely on the model to behave. The rules live outside it, in code and CI, so they hold whichever model is plugged in.

## The prompt

Add an AI model step for the job I describe. The model only suggests, the code decides: the code works out the allowed answers first and gives them to the model, and keeps the model's answer only if it's one of them, otherwise the result is unknown. If the code can answer on its own, the model isn't asked. Pin the model name in src/assistant/models.ts (exact version, never latest) and check the answer with zod. Use a fake model in the tests. Test a good answer, an answer that isn't JSON, an answer that isn't one of the allowed ones, and a case the code answers without the model.

Then add retries for model calls: a timeout on each call, and retry only timeouts and rate limits, up to 3 times with a longer wait each time. Any other error is thrown straight away, and running out of tries gives unknown. Test it with fake timers.

Finally, add an eval set: 20 real cases with the answer we know is right, including some where the right answer is none, and a test that scores a model against it. The bar is 90%: a fake model with 1 mistake passes, one with 5 mistakes fails. Log both scores, and add a pnpm eval script so CI can run it whenever the model changes.

Ask me before adding an SDK or a real model client. Always use this folder structure:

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
