# Autonomy: post-report mode / 自律運用: 事後報告モード

Added by issue #34. This file adds rules. It does not replace `factory.md`. Where `factory.md` or `AGENTS.md` say "never merge", the owner approves the exception for non-gated PRs by merging the PR that introduced this file. Everything else in those files stays in force.
Issue #34 で追加。`factory.md` を置き換えず、ルールを足すもの。「マージしない」という記述との差分は、このファイルを追加するPRをオーナーがマージすることで承認される。

## Default / 既定
The default is **post-report**: a PR that passes all conditions below is merged by `.github/workflows/automerge.yml` without waiting for the owner, and is reported afterwards. The owner reviews after the fact.
既定は **事後報告**。下の条件をすべて満たすPRは、オーナーを待たずに自動マージされ、あとで報告される。

## Conditions for auto-merge / 自動マージの条件
All must hold (logic in `.github/scripts/automerge-lib.mjs`):
1. Not a draft, not from a fork, no label `pause-automerge`.
2. No changed file is under an owner gate (below), and no gate label is set.
3. CI job `check` is successful on the PR head commit.
4. `e2e-preview` is successful on the PR head commit (commit status published by `e2e-preview.yml`).
5. The PR body has all required sections (below), each with content.
6. The brake is off (below).
7. It is not a factory loop PR: a PR linked to an issue labelled `factory-loop` (closing keyword or `factory/<number>-` branch), or carrying that label, or on a `factory/*` branch with no determinable issue, is never auto-merged (code `loop-held`); the owner merges it. See `factory-loop.md`. / ファクトリーループのPRは自動マージされない(`loop-held`)。

## Owner gates / オーナーゲート
These always need the owner, never auto-merged:
- Paths: `.github/`, `.kiro/agents/`, `.kiro/hooks/`, `.kiro/settings/`, `.kiro/steering/`, `app/migrations/`, `AGENTS.md`, `.gitleaks.toml`, `amplify.jsonc`, `app/amplify.jsonc`.
- Paths that define what CI checks: `.githooks/`, `app/scripts/`, `app/package.json`, `app/package-lock.json`, `app/.oxlintrc.json`, `app/tsconfig*.json`, `app/vite.config.ts`, `app/playwright.config.ts`. A PR cannot weaken its own `check`.
- Paths that call paid APIs (Amazon Bedrock): `app/server/`, `app/src/awsServices.ts`.
- Labels: `cost`, `permissions`, `brand`, `content-source`, `production`.
- The gates in `factory.md` (scope, paid API, migration, brand, production) still apply: if a PR touches one, label it so it is held. Labels are applied by the PR author, so they are a prompt and not a control. Only the paths above are enforced by the workflow; paid-API or brand changes elsewhere in `app/` depend on the author's label.

## Labels / ラベル
- `post-report`: merged without the owner, to be checked afterwards. Added by the workflow.
- `confirmed`: the owner has checked it. Added by the owner.
- `pause-automerge`: stops auto-merge for that PR.

## Brake / ブレーキ
Auto-merge stops when any of these is true:
- The PR has the label `pause-automerge`.
- The two latest completed `ci` runs on `main` both failed. Merges made with the workflow token do not start `push` runs, so the workflow dispatches `ci` on `main` after each auto-merge (`ci.yml` has `workflow_dispatch`) and the brake reads push and dispatch runs.
- The daily limit is reached: **100** merges per day, counted as PRs labelled `post-report` merged since 00:00 Asia/Tokyo (all search pages are read) (owner decision on issue #34). Override with the repository variable `AUTOMERGE_DAILY_LIMIT`.
The runner merges at most one PR per run, so the next run (started by the `workflow_run` of the dispatched `ci`, or by the 15-minute cron) reads a fresh `ci` result before it merges again.
Releasing the brake / ブレーキの解除: nothing auto-merges while the brake is on, so nothing dispatches `ci` either. The owner fixes `main` (or confirms a flaky failure) and then runs `ci` on `main` from the Actions tab (`workflow_dispatch`) or merges a fix. One successful run clears it. / オーナーが `main` を直すか、Actionsタブで `ci` を手動実行して成功させると解除されます。
Disabling the `automerge` workflow in the Actions tab stops everything.

## PR body, required sections / PR本文の必須セクション
Change / 変更内容; Commands run and results / 実行したコマンドと結果; Decisions taken with defaults / 既定値で決めたこと; Not verified / 未検証; Screenshots (#33) / スクリーンショット (write N/A if no UI change); How to revert / 戻し方. The PR template has them. A missing or empty section blocks the merge.

## Daily report / 日次報告
`.github/workflows/daily-report.yml` creates one issue per JST day, titled `日次報告 / Daily report YYYY-MM-DD`, label `daily-report`. It lists every post-report PR merged that day and reconciles the count of PRs merged by the workflow with the count labelled `post-report`. A mismatch is flagged in the issue.

## Revert / 戻し方
Open a PR that runs `git revert` on the merge commit. Do not force push or rewrite history (see `factory.md`). If the reverted change was wrong, label the original PR `confirmed` only after the revert merges.
