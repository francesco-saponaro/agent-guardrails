# Code that calls a language model

This is for apps that call a model at run time: a chatbot, a classifier, an assistant that books or sends things.
The model is the one part of the system you don't control. The provider can release a new version, retire the old
one, or the same version can answer differently tomorrow. So the rules live outside the model, in code and in CI,
and they hold whichever model is plugged in.

The short version: **the model can suggest; the code decides.**

## 1. Pin the version

- Call an exact model version, never a moving alias such as `…-latest`.
- Keep the model name in one config value, parsed at start-up like any other setting. Switching is then a
  one-line change that goes through a pull request.
- A new model arrives when the team chooses to switch, not when the provider moves a name.

## 2. A model's answer is outside input

- Parse every answer with a schema before using it, the same as a request body. Ask for structured output
  (JSON, tool calls) so there is a shape to check.
- Business rules are enforced in ordinary, tested code. The model proposes a booking; the code checks the slot is
  free, the shop is open and the customer exists, and only then saves it.
- Nothing the model says triggers an action on its own. Saving, sending, paying and deleting go through a
  function that checks the request first. For actions that can't be undone, ask a person.
- Text the model reads (a customer's message, a web page, a document) can contain instructions aimed at it.
  Checking the output in code is what makes that harmless.

## 3. Timeouts and retries, with a limit

Two different failures, two different retries:

| What went wrong | What to do |
| --- | --- |
| The call failed: timeout, rate limit, provider down | Retry a few times with a growing wait (for example 1 s, 2 s, 4 s, with some randomness). Then fall back to a second model or a safe message. |
| The answer has the wrong shape: invalid JSON, a missing field, a value the rules refuse | Send the error back and ask again, two or three times at most. Then fail safely or hand over to a person. |

- Every call has a timeout. A request that waits forever holds a user and a connection.
- Every retry loop has a maximum. Never retry forever: it hides the fault and multiplies the bill.
- Don't retry what can't succeed: a bad API key or a refused request fails the same way each time.
- A retry must not repeat a side effect. Do the action after the answer is accepted, once.

## 4. Test before switching

- Keep a fixed set of real cases with known right answers (often called evals or a benchmark). Include the ones
  that went wrong in the past.
- Run the set against the candidate model before changing the config value, and compare with the current score.
  If it drops, don't switch.
- Tests in the normal suite never call a real model: pass the model client in, and give the test a fake one that
  returns fixed answers, including broken ones. That is how the retry and fallback paths get tested.
- Run the set on a schedule too, with the pinned model. A drop there means something else changed.

## 5. Roll out slowly and watch

- Send the new model a small share of traffic first, behind the same config value.
- Log, per call: model name, how long it took, tokens, retries, and whether the answer passed the schema.
  Never log secrets, and treat users' messages as personal data.
- Keep the old model one switch away until the new one has run for a while.
- Set a spending limit or an alert at the provider.

## What the agent does

- Follows the rules above when writing or changing code that calls a model, and says so when existing code
  doesn't (for example a call with no timeout): it notes it, and fixes it only if that is the task.
- Never changes the model name, the prompts in production, the retry limits or the eval cases unless the person
  asked for that exact change. Each of them changes how the product behaves.
- Never weakens an eval case to make a new model pass. It is a test (rule 9).
- Adds an SDK only after asking (rule 6).

## What this doesn't replace

The same idea applies to the agent writing the code: a rule in `AGENTS.md` is only a request, and a new model may
read it differently. The pre-commit hook, CI and the protected branch don't depend on which model wrote the
change. When the team changes agent or model, run `check-guardrails.mjs` again and keep those three layers on.
