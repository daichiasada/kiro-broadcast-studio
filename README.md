# Kiro Broadcast Studio

Cute Kiros run a small TV world: an ad agency's agent makes commercials about the latest AWS and Kiro updates on a timer (a 15 second and a 30 second version each time, scripts written by Amazon Bedrock and checked for invented facts), a production company makes programs from official AWS and Kiro content, and a broadcast station only decides which program and which commercial airs, and when. Viewers watch at home. Each station floor stands for an IT layer (Business, Integration, Infrastructure & Ops). Click a Kiro to learn its role, or trigger an incident and watch the team react.
Built for AWS "Amplify Your Ideas" (Personal Expression) on Amplify Gen 3.

## Try it
No sign-up. Open the app and you are signed in as an automatic guest (a hidden account is created on first visit).
Use "Start with a fresh station" at the bottom to reset.
If the first load is slow, the backend is waking up (it sleeps when idle).

## Content policy
Programs and CM updates come from official AWS and Kiro sources only (aws.amazon.com, docs.aws.amazon.com, kiro.dev and the official Kiro videos). Videos are embedded unchanged with credit. Blog posts are retold in our own words with a link. See `app/shared/programs.json` and `app/shared/updates.json`.

## Breaking news
The server reads the public AWS Health Dashboard (no account needed). The "AWS Health" beacon in the cloud shows its state. If AWS Health reports a problem in the home Region (Tokyo), or you press "Run a breaking news drill", the station cuts the broadcast and airs an emergency bulletin. Events in other Regions are only listed, never dramatised.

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

## Software factory
Run `./factory.sh` from the repo root to work with the factory lead agent, or `./factory.sh "<intent>"` for a headless run. Roles, the loop, the definition of done and the human gates are in `.kiro/steering/factory.md`.

## Videos
`media/` is a Remotion workspace for CMs, demo videos and thumbnails (`cd media && npm install && npm run studio`). Rules in `.kiro/skills/video-production/SKILL.md`.

## Credentials
Keep AWS keys in `app/.env` (copy `app/.env.example`). The file is ignored by Git and a pre-commit check blocks commits that contain an AWS key. Run AWS commands through `app/scripts/aws.sh`, for example `./scripts/aws.sh aws sts get-caller-identity`. Prefer short-lived credentials (`aws login`) when you can.

## Deploy
```bash
aws login
cd app
aws amplifygen3 create --name kiro-broadcast-studio --region ap-northeast-1
aws amplifygen3 deploy
```
See `.kiro/specs/mvp-broadcast-studio/` for requirements, design and tasks.

## Trademarks
Kiro and the Kiro logo are trademarks of Amazon.com, Inc. or its affiliates. Kiro Broadcast Studio is an independent project and is not endorsed by Amazon. The Kiro logo is not stored in this repository; `media/scripts/fetch-brand.mjs` downloads it from the official Kiro repository.
