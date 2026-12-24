# Prompt for code that calls an AI model

With the skill installed, one line is enough: "Use the agent-guardrails skill to add the AI model setup." Without the skill, paste the prompt below. Check the result against [../../references/llm-in-the-app.md](../../references/llm-in-the-app.md). Why each part is there: [WHY.md](WHY.md), "AI model calls".

The idea behind it: never rely on the model to behave. The rules live outside it, in code and CI, so they hold whichever model is plugged in.

## The prompt

Add a way to ask a model to label software versions our rules don't know. The model only suggests, the rules decide. Pin the model names in a config file (exact versions, never latest), check the answer with zod, and if it's not valid return unknown. Use a fake model in the tests. Test a good answer, an answer that isn't JSON, and a product the rules already know never reaching the model.

Then add retries for model calls: a timeout on each call, and retry only timeouts and rate limits, up to 3 times with a longer wait each time. Any other error is thrown straight away, and running out of tries gives unknown. Test it with fake timers.

Finally, add an eval set: evals/labels.json with 20 products and the label we know is right (a mix of end-of-life, ending soon and supported), and a test that scores a model against it. The bar is 90%: a fake model with 1 mistake passes, one with 5 mistakes fails. Log both scores, and add a pnpm eval script so CI can run it whenever the model changes.
