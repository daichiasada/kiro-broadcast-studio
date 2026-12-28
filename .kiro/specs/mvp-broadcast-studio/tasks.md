# Tasks: MVP

Dates: plan backward from 2027-01-16 16:59 JST. Leave the last 3 days for video and article.

- [x] 1. Setup
  - [x] 1.1 Install/upgrade AWS CLI v2, confirm `aws amplifygen3 --help` works. Configure credentials.
  - [x] 1.2 Run `aws agent-toolkit add-skill --skill-name aws-amplify`. Save proof for submission.
  - [x] 1.3 `npm create vite@latest app -- --template react-ts`, add Tailwind, Vitest.
  - [x] 1.4 `aws amplifygen3 local init --type fullstack`. Set region ap-northeast-1. Commit.
- [x] 2. Database and auth (R5, R6)
  - [x] 2.1 Migration: `kiros`, `events`, `kiro_logs` with RLS and grants.
  - [x] 2.2 Guest bootstrap module (`src/guest.ts`) per design.md.
  - [x] 2.3 RLS test script: own=1, other=0, anon=0.
- [x] 3. Station UI (R1, R2, R3)
  - [x] 3.1 SVG cross-section with 3 rooms and layer labels.
  - [x] 3.2 KiroCharacter component and state machine (idle/move/work/alert).
  - [x] 3.3 Click-to-info panel.
  - [x] 3.4 Seed Kiros per guest and load state from DB.
- [ ] 4. Events and Bedrock (R4)
  - [x] 4.1 Event panel with `Add CM Slot`, `Gateway Spike`.
  - [x] 4.2 Node API `/api/react` with JWT forwarding.
  - [ ] 4.3 Connect Bedrock integration (Nova), schema-validated output, fallback table. (code written and unit-tested; live Bedrock call untested, needs AWS credentials and deploy)
  - [x] 4.4 Speech bubbles, persist logs and state.
- [x] 3b. Three buildings with CM Creator, Program Creator and Viewer Kiros (R9)
- [x] 3c. CM spots of 15/30 s about AWS and Kiro updates (R10)
  - [ ] 3c.1 Before submission: re-check `shared/updates.json` against kiro.dev/changelog and AWS What's New, replace stale items.
- [ ] 3d. TV programs and channel (R12)
  - [x] 3d.1 Define programs (3 videos, 3 article programs, official sources only)
  - [x] 3d.2 Channel: program, break, program; skip to next break
  - [x] 3d.4 Production company (R12): own building, autonomous research/plan/produce/deliver, station decides which program and when, stand-by screen, reports back
  - [ ] 3d.3 Before submission: re-check every program source and that each YouTube video still embeds
- [ ] 3e. Breaking news from AWS Health (R13)
  - [x] 3e.1 Server: /api/health reads the public feed (cache, limits, cleaning, tests)
  - [x] 3e.2 Beacon, bulletin screen, channel interrupt, Kiro reactions, drill button
  - [ ] 3e.3 Before submission: check the feed URL still works and the bulletin shows nothing from other Regions
- [x] 3f. The Cloud as an AWS service map (R14)
- [x] 3g. CM agent: periodic trigger, Bedrock script, 15 s and 30 s versions (R10)
- [x] 5. Resilience and polish (R7)
  - [x] 5.1 Wake-up/loading state and error handling.
  - [x] 5.2 Accessibility: keyboard focus on Kiros, reduced motion.
  - [x] 5.3 English copy review.
- [ ] 6. Deploy
  - [x] 6.1 `aws amplifygen3 create` and `deploy` to preview, verify Bedrock path (a green deploy does not prove the AI call works; check logs). Done: https://preview-qma3--kiro-broadcast-studio.amplify.app . Verified in the cloud: guest sign-in, Gateway Spike lines and CM scripts from Bedrock (tile says Live replies), AWS Health feed, no failed requests.
  - [ ] 6.2 Promote to production in ap-northeast-1. Test as a fresh guest in a private window.
  - [ ] 6.3 Estimate running cost for the article.
- [ ] 7. Submission
  - [ ] 7.1 README (setup, architecture, guest mode, sleep note). Public GitHub repo.
  - [ ] 7.2 Demo video under 3 min, English.
  - [ ] 7.3 Article 500+ words with all required sections.
  - [ ] 7.4 Final check of Rules page, then submit before the deadline.
  - [ ] 7.5 Day before judging: open app, `aws amplifygen3 backend resume` if needed.

## Deploy runbook (task 6)
Credentials live in `app/.env` (ignored by Git). Run AWS commands through `app/scripts/aws.sh`.
```bash
cd app
./scripts/aws.sh aws amplifygen3 create --name kiro-broadcast-studio --region ap-northeast-1   # done: scoped IAM role, preview + production
./scripts/aws.sh aws amplifygen3 integration connect bedrock --name ai \
  --arn arn:aws:bedrock:ap-northeast-1:<account>:inference-profile/jp.amazon.nova-2-lite-v1:0 --env preview --env production   # done
./scripts/aws.sh aws amplifygen3 deploy --env preview        # 6.1
./scripts/aws.sh aws amplifygen3 logs get --env preview ...  # check /api/cm and /api/react really reached Bedrock
./scripts/aws.sh aws amplifygen3 deploy --env production     # 6.2, only after preview is verified
```
Model: `jp.amazon.nova-2-lite-v1:0` (Japan-only inference profile, tested with the CM script prompt). Fallback: `apac.amazon.nova-lite-v1:0`.
A green deploy does not prove the AI calls work: check the logs. After the contest, disable the access key.
