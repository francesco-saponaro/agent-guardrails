# Security defaults

## Outside input goes through a schema

Anything that comes from outside the code is untrusted: HTTP bodies and query strings, uploaded files, environment
variables, config files, other programs' output, data read back from storage written by another service.

Parse it with a schema at the edge, then work only with the parsed value:

```ts
const Body = z.object({ name: z.string().trim().min(1).max(100), endpointIds: z.array(z.string()).max(500) });
const parsed = Body.safeParse(await c.req.json());
if (!parsed.success) return c.json({ error: "invalid-body", issues: parsed.error.issues.slice(0, 20) }, 400);
```

- Put **limits** in the schema (lengths, array sizes, number ranges): a valid shape can still be a denial of service.
- A broken config file must **fail loudly**, never fall back to "allow everything".
- Environment variables: parse them once at start-up with a schema, and stop with a clear message if one is missing.

## Secrets

- Never in code, tests, fixtures, docs or commit messages. Use obviously fake placeholders in examples.
- `.env*` is in `.gitignore` (keep a committed `.env.example` with names only, no values).
- A secret scanner (secretlint, gitleaks) runs in the pre-commit hook and in CI.
- Anything sent to a browser or bundled into a mobile app is public: `VITE_*`, `NEXT_PUBLIC_*`, `EXPO_PUBLIC_*`.
  A key that must stay secret lives on a server, and the app calls the server.
- If a secret was ever committed, removing it in a new commit is not enough: it is in the history. Tell the person
  to rotate (replace) it.

## Running other programs

- `execFile(cmd, [args…])` or `spawn(cmd, [args…])` without `shell: true`. Each argument reaches the program as it
  is, so a value like `host; rm -rf ~` stays a harmless string.
- Never build a command line by joining strings.
- Give each run a timeout.

## HTTP APIs

- **Size limit first**, before reading the body (for example Hono's `bodyLimit`).
- **Checks in a fixed order:** size → format (valid JSON) → schema → consistency between fields → one database
  transaction. Each step refuses with a clear reason (`400`, `413`, `415`, `422`) and nothing is half-saved.
- **Errors:** a plain `500` with no stack trace or SQL in the response; details go to the server log.
- **Listening address:** with no login yet, listen on `127.0.0.1`, not `0.0.0.0`.
- **CORS:** don't open it if a same-origin proxy will do. If it must be open, list exact origins, never `*` with
  credentials.
- **Repeated requests:** make imports idempotent (the same upload twice is recognised and skipped, for example by a
  serial number or a hash).

## Databases

- Constraints in the database, not only in code: `NOT NULL`, unique keys, foreign keys with a deliberate
  `ON DELETE`, `CHECK`s for allowed values. Name them, so an error says which rule was broken.
- One transaction per logical write.
- Parameterised queries or an ORM's query builder only; never SQL built from strings.
- Migrations are files in the repo, reviewed like code. Migrations on shared or production databases need a yes.
- An audit log that can only be added to (a trigger that refuses `UPDATE` and `DELETE`), written even for refused
  requests.

## Scanners, scrapers and anything that touches other people's systems

- An allow-list of targets, checked in code before every connection, and a test that proves a target outside it is
  refused. The agent never edits the allow-list.
- One target at a time, with a delay between connections.
- A demo or test uses saved results, never a live scan.

## Mobile (React Native / Expo)

- Tokens on the device go in secure storage (`expo-secure-store`), never in AsyncStorage or plain files.
- No secrets in `app.json`, `app.config.*`, `eas.json` or `EXPO_PUBLIC_*`.
- Deep links and push payloads are outside input: parse them with a schema.
- New permissions and their explanation texts need a yes: the stores review them and users see them.
- `eas update` and store builds reach real users: always ask first.
