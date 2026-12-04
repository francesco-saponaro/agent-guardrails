# Testing

## Tests first, every time

1. Write the test for the behaviour you are about to add, or for the bug you are about to fix.
2. Run it and see it fail, for the reason you expect (not a typo or an import error). Keep that output: it goes in
   the report.
3. Write the smallest code that makes it pass.
4. Run the whole suite.

A test that never failed may not be testing anything.

## Never weaken a test

- No deleting a test, no `.skip`, no `.only` left behind.
- No loosening an expected value to match what the code now does.
- No updating a snapshot without reading the difference and saying why it is right.
- Never change a test and the code it tests in the same step without saying why.
- If a test is genuinely wrong (it expects something the spec never said, or you wrote a wrong value), say so
  plainly, fix the test on its own, and explain it in the report.

## Repeatable tests

A test must give the same result every time, on every machine:

| Problem | Fix |
| --- | --- |
| Depends on today's date | Pass `now` in as a parameter (`rules(server, { now })`); in tests use a fixed date. |
| Calls the internet | Inject `fetch` (or a client) and pass a fake in tests. CI must pass with no network. |
| Random ids | Inject the id generator, or assert on shape, not value. |
| Order between tests | Each test builds its own data. A fresh in-memory database per test is cheap. |
| Timing (`setTimeout`, retries) | Make the wait injectable (`intervalMs`), or use the test runner's fake timers. |

## Test the real thing where it matters

- **HTTP:** call the app object directly, no server (`app.request("/api/x")` in Hono, `supertest` for Express).
- **Database:** use a real database engine in tests (PGlite runs real Postgres in memory) rather than mocking
  queries. Constraints and migrations are part of what you are testing.
- **UI:** render the component and check what a person would see (Testing Library queries by role and text), not
  internal state.
- **Guardrails get tests too:** the allow-list refuses an outside target; a bad upload is refused with the right
  reason; an oversize body gets `413`.

## What to use

| Stack | Runner | Notes |
| --- | --- | --- |
| Node, TypeScript libraries, APIs | Vitest | Native TypeScript and ESM, Jest-compatible API, fast watch mode |
| React web | Vitest + jsdom + `@testing-library/react` | |
| React Native / Expo | Jest + `jest-expo` + `@testing-library/react-native` | Metro and native module mocks expect Jest |
| Zero-dependency scripts | `node:test` | Built into Node, nothing to install |
