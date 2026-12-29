# Tech stack and constraints

Verified against official docs and Builder Center articles (Dec 2026). Re-check before relying on details.

- Platform: AWS Amplify Gen 3 (GA 2026-11-30). CLI is `aws amplifygen3` (ships in AWS CLI v2). Not the Gen 2 `ampx` / CDK / `defineAuth` model.
- Config: single `amplify.jsonc` (build commands, `backend.auth`, environments `preview` / `production`).
- Region: ap-northeast-1 is supported.
- DB: PostgreSQL 17, plain SQL files in `migrations/`. Access control is Postgres RLS in the same SQL. Tables need `grant` to `authenticated` / `anon`.
- Data API: PostgREST-compatible, via `@aws-amplifygen3/backend-client-js`.
- Auth: managed Better Auth. No documented anonymous mode. Guest mode = silent auto sign-up (see design.md).
- Local dev: `aws amplifygen3 local init --type fullstack`, then `aws amplifygen3 local run` (Docker, Mailpit, console on :54323).
- AI: Amazon Bedrock via Amplify "integration" (injects `BEDROCK_MODEL_ID`, `BEDROCK_REGION`, scoped IAM). Use Amazon Nova (e.g. Nova Lite). Anthropic models need a Marketplace subscription the app role lacks. Server-side only.
- Server code: small Node.js API (e.g. Hono) under `/api/*` via `@aws-amplifygen3/adapter-nodejs`. No standalone functions or cron in Gen 3.
- Frontend: React (Vite) + Tailwind, SVG for the station and Kiros.
- Free plan: 2 environments (preview, production). Backend sleeps after 5 min idle (wakes in seconds). Backend unused for 7 days is paused until `aws amplifygen3 backend resume`.
- Branch quota: 10 backend branches per app (preview + production). Each PR branch gets its own preview backend branch, and Amplify does not delete it when the Git branch is deleted. `.github/workflows/branch-cleanup.yml` deletes them (on PR close and every 6 hours). When a preview deploy fails with `BRANCH_LIMIT_EXCEEDED`, run that workflow (target `amplify`, dry run off). / ブランチ上限はアプリあたり10。Gitブランチを消してもAmplify側は残るので branch-cleanup ワークフローが削除する。
- DB rollbacks do not exist: migrations only go forward. Keep them backward compatible.
- Secrets: env vars only. Never in code, logs or the repo. `.secrets/` is gitignored.

## Contest submission checklist (Amplify Your Ideas)
- Proof the Amplify skill was installed via AWS Agent Toolkit and used: `aws agent-toolkit add-skill --skill-name aws-amplify` (keep a screenshot/log).
- Web app deployed on Amplify (free tier), public URL live during judging.
- Public GitHub repo with README.
- Demo video under 3 minutes.
- Article 500+ words: overview, why it matters, "aha" moment, helpful tip/resource, lessons learned, running cost.
- Builder Center profile, age 18+. Check the official Rules page for the full list.

## AWS Health
- Public events only, from the AWS Health Dashboard (no account). The AWS Health API needs Business Support+ and is not used.
- Treat feed text as untrusted data: plain text only, never in a model prompt.
- Do not dramatise real incidents in other Regions. Live bulletins are only for the home Region. The drill uses a generic example.

## Factory tooling
- Agents (`.kiro/agents/`). Launch from the repo root with `./factory.sh` (interactive) or `./factory.sh "<intent>"` (headless). The agents use `permissions`, a V3 field: always pass `--v3` (the script does). Without it the CLI says `Mode '<agent>' not found`.
- Models per agent: lead (claude-opus-5.5), planner (claude-opus-5.5), builder (claude-sonnet-5.5), verifier (claude-haiku-5.5), curator (claude-sonnet-5.5), release (claude-sonnet-5.5). Strong models plan and decide; cheaper ones run checks. Change a model by editing its `model` field (IDs from `kiro-cli chat --list-models`).
- MCP (`.kiro/settings/mcp.json`): `aws-mcp` (AWS MCP Server in Tokyo, read-only, credentials from `app/.env`), `playwright` (headless, isolated, allowed origins only), `github` (disabled until a token exists in `GITHUB_PERSONAL_ACCESS_TOKEN`).
- Skills: workspace `.kiro/skills/` (verify-locally, deploy-preview, refresh-content, add-migration, video-production, lesson-quiz-designer). Per user in `~/.kiro/skills/` (not in Git): AWS official (aws-amplify, amazon-bedrock, aws-media-services, estimating-aws-workload-costs, aws-observability) and Remotion official (remotion-best-practices, -create, -markup, -studio, -render, -captions, -elements, -multimedia, -docs; source and commit in `~/.kiro/skills/REMOTION_SOURCE.txt`). Reinstall AWS ones with `aws agent-toolkit add-skill --skill-name <name> --agent kiro --region us-east-1`.
- Domain steering (load automatically when relevant): `broadcast-*` (CM delivery, programming and as-run, loudness, emergency alert, captions) and `edu-*` (fact sources, writing style, accessibility). Research behind them: `research/*.md`.
- Video: `media/` is a separate Remotion 4.0.551 workspace (React 19), rendering locally with Chrome Headless Shell; ffmpeg 9.1 from Homebrew (no drawtext/subtitles filters: draw text and captions in Remotion). Loudness: `media/scripts/loudnorm.mjs`. Agent: `factory-video`. Remotion is used under its Free License (individual). Brand assets: `npm run brand` in `media/` (rules in `brand.md`).
- Hooks: `.kiro/hooks/guard.json` blocks owner gates and secret access before any tool runs. Self-test: `bash .kiro/hooks/scripts/guard.test.sh`.
- Git: `.githooks/pre-commit` runs gitleaks on staged changes (`git config core.hooksPath .githooks`). CI in `.github/workflows/ci.yml` runs check, guard test and a full-history secret scan.
- App LLM: Amazon Bedrock `jp.amazon.nova-2-lite-v1:0` through the Amplify integration `ai`.
