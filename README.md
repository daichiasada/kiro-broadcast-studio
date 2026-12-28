# Kiro Broadcast Studio

Cute Kiros live and work in a cross-section of a virtual broadcast station. Each floor stands for an IT layer
(Business, Integration, Infrastructure & Ops). Click a Kiro to learn its role, or trigger an event and watch the team react.
Built for AWS "Amplify Your Ideas" (Personal Expression) on Amplify Gen 3.

## Try it
No sign-up. Open the app and you are signed in as an automatic guest (a hidden account is created on first visit).
Use "Start with a fresh station" at the bottom to reset.
If the first load is slow, the backend is waking up (it sleeps when idle).

## Stack
React + Vite + Tailwind (SVG) / Amplify Gen 3 (PostgreSQL 17, managed Better Auth, Data API) / Node API (Hono) / Amazon Bedrock (Nova).
Per-guest isolation uses Postgres row-level security.

## Run locally (Docker required)
```bash
cd app
npm install
aws amplifygen3 local run          # backend + Vite dev server
# optional, second terminal: the /api server (falls back to canned replies without AWS credentials)
AMPLIFY_BACKEND_URL=http://localhost:3001 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local npm run dev:api
npm test
node scripts/rls-check.mjs         # needs the two env vars above
```

## Deploy
```bash
aws login
cd app
aws amplifygen3 create --name kiro-broadcast-studio --region ap-northeast-1
aws amplifygen3 deploy
```
See `.kiro/specs/mvp-broadcast-studio/` for requirements, design and tasks.
