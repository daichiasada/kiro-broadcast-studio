---
name: deploy-preview
description: Deploy kiro-broadcast-studio to the AWS Amplify preview environment in ap-northeast-1 and prove it works (e2e against the preview URL, deployment logs for Bedrock calls). Use when asked to deploy, ship to preview, or check the cloud. Never for production.
---
# Deploy to preview

From `app/`. Credentials come from `.env` through `./scripts/aws.sh`. Never read `.env`.

1. `npm run check` must pass first.
2. `./scripts/aws.sh aws amplifygen3 deploy --env preview` (takes about a minute; migrations run first and only move forward).
3. Take the `Visit:` URL from the output (today: https://preview-qma3--kiro-broadcast-studio.amplify.app).
4. `E2E_BASE_URL=<url> npm run e2e`.
5. Logs: `./scripts/aws.sh aws amplifygen3 logs get --env preview` and look for `bedrock failed` or `cm script failed`. Real Bedrock shows as "Live replies" on the Bedrock tile.
6. If something is wrong, report the deployment id and the failing fact. Rolling back or promoting is an owner gate.

Production (`--env production`), promote, rollback and deletes are blocked by the guard hook and need the owner.
Bedrock integration `ai`: model `jp.amazon.nova-2-lite-v1:0`. New env variables or integrations apply only on the next deploy.
