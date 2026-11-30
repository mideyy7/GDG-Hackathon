# Running DevCore locally (and the recorded demo)

Notes from getting DevCore running end to end on a Mac in November 2026, and recording
[`devcore-demo.mp4`](devcore-demo.mp4): a real task run from the Android app against the test repo
[mideyy7/devcore-demo](https://github.com/mideyy7/devcore-demo).

## What the demo shows

1. **Before.** `src/server.js` on `main` has no rate limiting. Seven wrong-password logins all get `401`.
2. **The run.** In the Android app: type *"Add rate limiting to the POST /login endpoint: allow at most 5
   attempts per minute per IP address and respond with HTTP 429 when the limit is exceeded."*, review the
   plan (`src/server.js`, `package.json`), approve, watch the agent terminal, done in about 70 seconds.
3. **After.** DevCore opened [issue #1](https://github.com/mideyy7/devcore-demo/issues/1) and pushed commit
   `fdea1b2` to branch `openclaw/80a7b18a-add-rate-limiting-to-the-post-login-endpoi`: `express-rate-limit`,
   5 requests/minute on `/login`. The reviewer approved it on iteration 1 and the security gate passed.
   The same seven logins on that branch: attempts 1–5 get `401`, 6–7 get `429 Too Many Requests`.

## What you need

| Thing | Where | Used by |
| --- | --- | --- |
| GitHub OAuth app | github.com/settings/developers. Homepage `http://localhost:3001`, callback `http://localhost:3001/api/auth/github/callback` | gateway (sign-in, repo access) |
| OpenRouter API key + a few dollars of credit | openrouter.ai/keys | planner, generator, reviewer, security check |
| Supabase project (free tier) | supabase.com. Run [`schema.sql`](schema.sql) in the SQL editor | runs, plans, sessions, run events |

The repo only ships the `run_events` migration. [`schema.sql`](schema.sql) recreates `task_runs` and
`user_preferences` from how the services read and write them, and turns on RLS so the anon key can't read
stored GitHub tokens (the services use the service-role key).

## Setup

```bash
npm install                                   # from the repo root (workspaces)
(cd packages/llm-router && npx tsc -p .)      # services import its dist/
for s in openclaw-gateway orchestrator agent-runner openclaw-engine; do
  cp docs/local-demo/env/$s.env.example services/$s/.env   # then fill in the blanks
done
```

Start each service with its env exported (the LLM router reads model env vars when it is first imported,
which can be before a service's own `dotenv.config()` runs):

```bash
for s in openclaw-engine agent-runner orchestrator openclaw-gateway; do
  (cd services/$s && set -a && . ./.env && set +a && npx ts-node-dev --transpile-only src/index.ts) &
done
```

Health checks: `curl localhost:3001/health`, `:3010`, `:3030`, `:3040`.

## Things that needed working around

**1. Planning needs the OpenClaw CLI.** `services/openclaw-engine` always plans by running the external
`openclaw` binary (`openclawCliPlanner.ts`), which isn't in this repo. [`openclaw-shim.js`](openclaw-shim.js)
stands in for `openclaw agent --local --json --message <prompt>`: it sends DevCore's own planner prompt to
OpenRouter and prints JSON in the shape the planner parses. Point `OPENCLAW_CLI_BIN` at it (absolute path) with
`OPENCLAW_CLI_MODE=agent-local`.

**2. Running on OpenRouter only.** In `packages/llm-router/src/config.ts` the generator and reviewer roles use
`provider: 'zai'` (a direct Z.AI key, `ZAI_API_KEY`) and only fall back to OpenRouter on timeouts and 5xx/429.
A missing Z.AI key throws instead of falling back. For the demo I changed those roles to
`provider: 'openrouter'` locally (`sed -i '' "s/provider: 'zai'/provider: 'openrouter'/g" packages/llm-router/src/config.ts`,
then rebuild) and set OpenRouter model IDs in the env. Alternatively, add a `ZAI_API_KEY`.

**3. RAG needs Z.AI embeddings and pgvector.** `ragSearch` calls Z.AI embeddings and a `match_file_embeddings`
RPC over a `file_embeddings` table that isn't in the schema. `RAG_ENABLED=false` turns it off; fine for small repos.

**4. The Android app expects one origin.** It calls `/api/*` (gateway, :3001) and `/orchestrator/api/*`
(orchestrator, :3010) on the same base URL. The web dashboard's Vite dev server does that routing; for the app,
[`proxy.js`](proxy.js) does it on :3002 (it streams, so the live agent terminal's SSE works).

**5. Android emulator wiring.** Build with `./gradlew assembleDebug -PserverBaseUrl=http://localhost:3001`, then
`adb reverse tcp:3001 tcp:3002` so the app reaches the proxy. GitHub sign-in: the app stores its session ID in
`shared_prefs/coredev_session.xml` (`adb shell run-as com.devclaw.dashboard cat shared_prefs/coredev_session.xml`);
opening `http://localhost:3001/api/web/auth/github?userId=<that id>` in a desktop browser completes OAuth for the
app's session, then tap **Already connected? Refresh**. (Avoids Chrome first-run setup inside the emulator.)

## Findings worth fixing

- **No pull request is ever opened.** The run ends with an issue and a reviewed branch. Nothing in the services
  or packages calls GitHub's pull-request API (the architecture doc's `report-generator` service doesn't exist),
  so `task_runs.pr_url` is never set. The README and landing page say "pull request".
- **OAuth scope is broad.** Sign-in requests `repo`: read/write to all of the user's public and private repos.
- **Name mismatch.** The Android app's title says "CoreDev"; the README and site say DevCore.
- **Reject button wraps.** On the plan card, "Reject" next to "Refine" wraps one letter per line on a Pixel 7 width.

## Credentials used for the demo

The OAuth app, OpenRouter key and Supabase project created for the recording were personal and temporary.
None of their values are in this repo.
