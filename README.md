# Kiro Broadcast Studio

Cute Kiros run a small TV world: an ad agency's agent makes commercials about the latest AWS and Kiro updates on a timer (a 15 second and a 30 second version each time, scripts written by Amazon Bedrock and checked for invented facts), a production company makes programs from official AWS and Kiro content, and a broadcast station only decides which program and which commercial airs, and when. Viewers watch at home. Each station floor stands for an IT layer (Business, Integration, Infrastructure & Ops). Click a Kiro to learn its role, or trigger an incident and watch the team react.
Built for AWS "Amplify Your Ideas" (Personal Expression) on Amplify Gen 3.

## Try it
No sign-up. Open the app and you are signed in as an automatic guest (a hidden account is created on first visit).
Use "Start with a fresh station" at the bottom to reset.
If the first load is slow, the backend is waking up (it sleeps when idle).

## Content policy
Programs and CM updates come from official AWS and Kiro sources only (aws.amazon.com, docs.aws.amazon.com, kiro.dev and the official Kiro videos). Videos are embedded unchanged with credit. Blog posts are retold in our own words with a link. One exception (spec change, needs owner approval, Refs #197): Japanese folktale programs may use public-domain works from Aozora Bunko (aozora.gr.jp) only. Each work is pinned by its Aozora work ID, and we record the author, the author's death year and Aozora's copyright field. Works with a copyright mark are excluded. We translate and narrate them ourselves and credit the original work and its Aozora card. Article text of index sites such as miscdot.com is never copied. See `.kiro/specs/folktale-programs/`. See `app/shared/programs.json` and `app/shared/updates.json`.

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
Work is managed through GitHub Issues: the owner only approves Issues and reviews/merges PRs (see "Issue-driven flow" in `.kiro/steering/factory.md`). 作業はIssueで管理し、オーナーはIssueの承認とPRのレビュー・マージだけを行います(`.kiro/steering/factory.md` の「Issueで進める流れ」)。

Run `./factory.sh` from the repo root to work with the factory lead agent, or `./factory.sh "<intent>"` for a headless run. Roles, the loop, the definition of done and the human gates are in `.kiro/steering/factory.md`.

## Post-report mode / 事後報告モード
EN: PRs that pass CI (`check`), the preview e2e (`e2e-preview`) and the owner gates are merged automatically by `.github/workflows/automerge.yml` and reported afterwards. Rules: `.kiro/steering/autonomy.md`. Gated PRs (`.github/`, `.kiro/agents|hooks|settings|steering`, `app/migrations/`, `AGENTS.md`, production config) still wait for the owner.
JA: CI (`check`)、プレビューe2e (`e2e-preview`)、オーナーゲートを通ったPRは自動マージされ、事後に報告されます。ルールは `.kiro/steering/autonomy.md`。ゲート対象のPRは従来どおりオーナーを待ちます。

- [Merged but unchecked PRs / 未確認のPR](https://github.com/daichiasada/kiro-broadcast-studio/pulls?q=is%3Apr+is%3Amerged+label%3Apost-report+-label%3Aconfirmed): add the label `confirmed` after you check one. 確認したらラベル `confirmed` を付ける。
- [Daily reports / 日次報告](https://github.com/daichiasada/kiro-broadcast-studio/issues?q=is%3Aissue+label%3Adaily-report): one issue per day (JST).
- Pause: label a PR `pause-automerge`, or disable the `automerge` workflow. 止めるには PR に `pause-automerge` を付けるか、`automerge` ワークフローを無効化。
- Brake / ブレーキ: stops by itself after two failed `ci` runs on `main`, or at 100 merges per day (variable `AUTOMERGE_DAILY_LIMIT`). `main` のciが2回連続で失敗、または1日100件で自動停止。

## Factory loop / ファクトリーの自走ループ
EN: `.github/workflows/factory-loop.yml` runs every 2 hours and, while no stop condition holds, opens one issue with the label `kiro` for the next idea in `.kiro/specs/backlog/alive-world.md`. Kiro specs, builds and verifies it and opens a PR. The owner always merges loop PRs (code `loop-held`). Rules, stop codes and defaults: `.kiro/steering/factory-loop.md`.
JA: `.github/workflows/factory-loop.yml` が2時間ごとに動き、停止条件に当てはまらない間、`.kiro/specs/backlog/alive-world.md` の次のアイデアについて `kiro` ラベル付きの issue を1件作ります。Kiroが仕様化、実装、検証してPRを出します。ループのPRは常にオーナーがマージします(`loop-held`)。

- Enable / 有効化: set the repository variable `FACTORY_LOOP_ENABLED` to `true`. Try first with the workflow's `dry_run` input. 変数 `FACTORY_LOOP_ENABLED` を `true` にする。先に `dry_run` で試せます。
- Stop / 停止: unset the variable, disable the `factory-loop` workflow, or label a PR `pause-automerge`. 変数を外す、ワークフローを無効化、またはPRに `pause-automerge` を付ける。
- Limits / 上限: `FACTORY_LOOP_DAILY_LIMIT` (default 3 issues per JST day), `FACTORY_LOOP_MAX_OPEN_PRS` (default 2 open `factory/*` PRs). It also stops after two failed `ci` runs, or when ideas run out. 既定は1日3件、オープンPR 2件。ciが2回連続で失敗、またはネタ切れでも止まります。

## Videos
`media/` is a Remotion workspace for CMs, demo videos and thumbnails (`cd media && npm install && npm run studio`). Rules in `.kiro/skills/video-production/SKILL.md`.

## Credentials
Keep AWS keys in `app/.env` (copy `app/.env.example`). The file is ignored by Git and a pre-commit check blocks commits that contain an AWS key. Run AWS commands through `app/scripts/aws.sh`, for example `./scripts/aws.sh aws sts get-caller-identity`. Prefer short-lived credentials (`aws login`) when you can.

## Deploy
Amplify is connected to this GitHub repository (root directory `app/`):
- Every pull request deploys to the `preview` environment, and Amplify posts the URL on the PR.
- Merging into `main` deploys to `production`.
- `main` is protected: pull requests only, CI (`npm run check`, guard test, secret scan) must pass, and the owner reviews.
- Amplify's Git deployments read `migrations/` from the repository root, so `migrations/` mirrors `app/migrations/` (`cd app && npm run migrations:sync`; `npm run check` fails if they differ).
Manual deploy from a laptop still works for preview: `cd app && ./scripts/aws.sh aws amplifygen3 deploy --env preview`.

## Trademarks
Kiro and the Kiro logo are trademarks of Amazon.com, Inc. or its affiliates. Kiro Broadcast Studio is an independent project and is not endorsed by Amazon. The Kiro logo is not stored in this repository; `media/scripts/fetch-brand.mjs` downloads it from the official Kiro repository.
