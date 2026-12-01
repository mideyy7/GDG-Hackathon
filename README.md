# DevCore

**Turns a plain-English task into reviewed code on a GitHub branch, ready for a pull request.**

🏆 **Best Workflow Innovation, Google Developer Group AI Hackathon 2026.** Built by a team of four that I led.

**Stack:** TypeScript · Node.js · Express · React · Vite · Kotlin · Jetpack Compose · Supabase (PostgreSQL, pgvector) · GitHub API · Turborepo

<a href="https://mideyy7.github.io/assets/devcore-demo.mp4">
  <img src="docs/local-demo/devcore-demo-poster.jpg" alt="Watch the DevCore demo" width="720">
</a>

*▶ [Watch the demo](https://mideyy7.github.io/assets/devcore-demo.mp4): a recorded run, from task to reviewed branch.*

## The problem

Most AI coding tools write code and stop there. In a real team, a change also needs a plan, a review,
a security check, and a branch that a person can review before anything is merged. DevCore covers
that whole process.

## How it works

1. **Submit a task** in plain English, for example "add rate limiting to the login endpoint", from the
   web dashboard, the Android app, Telegram or WhatsApp.
2. **A plan comes first.** DevCore lists the files it will change and the risks, using semantic search
   over the repository (pgvector).
3. **A person decides.** They approve, reject or refine the plan, and nothing runs until they do.
4. **Generator and reviewer agents** iterate on the code for up to three rounds of feedback.
5. **A security review** can block risky code before anything is pushed.
6. **The code is pushed to a new GitHub branch**, linked to an issue and ready for a pull request.

A live **Agent Terminal** streams every step to the dashboard and the Android app over Server-Sent Events.

## Architecture

A TypeScript monorepo of small services:

| Component | Role |
| --- | --- |
| `services/openclaw-gateway` | Sign-in (GitHub OAuth), routing, linking users to repositories |
| `services/orchestrator` | Workflow state, the approval gate, task dispatch, run events over SSE |
| `services/openclaw-engine` | Planning, plan revision, semantic retrieval of repository context |
| `services/agent-runner` | The generator and reviewer loop, plus validation and security stages |
| `packages/llm-router` | Routes calls to models and providers, with retries, JSON mode and usage logging |
| `apps/dashboard` | Web dashboard (React, Vite, Tailwind) |
| `apps/dashboard-android` | Native Android client (Kotlin, Jetpack Compose) |
| `apps/telegram-bot`, `apps/whatsapp-bot` | Chat interfaces: `/task`, `/approve`, `/refine`, `/status` and more |

## Native Android app

After the hackathon I built a native Android client that does everything the web dashboard does:
GitHub sign-in, choosing a repository, submitting tasks, approving or refining plans, run history, and
the live Agent Terminal. It talks to the same backend, which needed no changes.

- **34 Kotlin source files, about 2,900 lines, 58 tests.**
- **Unidirectional state**: each screen has one ViewModel that holds all of its state in a single
  `StateFlow`, and the screen draws whatever the current state is.
- **Networking** uses Retrofit, OkHttp and kotlinx.serialization. Android has no browser `EventSource`,
  so the live terminal reads Server-Sent Events through OkHttp.
- **Dependencies are wired by hand**, because the app is small enough that Hilt would add ceremony
  without real benefit.
- **Testing**: ViewModels are tested against a fake repository, and the networking layer against
  MockWebServer with real serialisation. Compose UI tests run on the JVM through Robolectric, so they
  don't need an emulator.

## Running locally

Requirements: Node.js 20+, npm 10+, a Supabase project, a GitHub OAuth app, and API keys for the
model providers.

```bash
npm install
npm run dev            # every service and the dashboard

# Android
cd apps/dashboard-android && ./gradlew assembleDebug testDebugUnitTest
```

Each service reads its own `.env` file. For a full walkthrough, including the database schema and
example environment files, see [docs/local-demo](docs/local-demo/README.md).

## Team

Built at the Google Developer Group AI Hackathon by Ayomide Ojediran, Ern Qi Teng, Fidel Ehirim and Leena Dany.
