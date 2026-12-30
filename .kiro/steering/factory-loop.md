# Factory loop: Kiro is alive / ファクトリーループ: Kiroが生きている

Added by issue #6. This file adds rules. It does not replace `factory.md`, `autonomy.md` or `AGENTS.md`. Logic: `.github/scripts/factory-loop-lib.mjs` (decisions), `.github/scripts/factory-loop.mjs` (runner), `.github/workflows/factory-loop.yml` (schedule).
Issue #6 で追加。`factory.md`、`autonomy.md`、`AGENTS.md` を置き換えず、ルールを足すもの。

## Concept / 考え方
The factory keeps working on its own: it picks the next idea from `.kiro/specs/backlog/alive-world.md`, opens one issue, and Kiro builds it. Every merge stays with the owner.
ファクトリーが自分で動き続ける。`.kiro/specs/backlog/alive-world.md` から次のアイデアを選んで issue を1件作り、Kiroが実装する。マージは常にオーナーが行う。

## The loop and who does each step / ループと各ステップの担当
| Step / 段階 | Who / 担当 |
|---|---|
| idea: pick the next unused backlog idea (`A<n>`) / アイデア選び | `factory-loop` workflow (scheduled, no model call) |
| issue: open one bilingual issue with labels `kiro`, `factory`, `factory-loop` / issue作成 | `factory-loop` workflow |
| spec: EARS criteria, spec change marked "Spec change: needs owner approval" / 仕様 | Kiro cloud session (started by the label `kiro`) |
| build and verify: branch `factory/<issue>-slug`, `npm run check`, tests / 実装と検証 | Kiro cloud session |
| PR: PR template sections, `Closes #<issue>` / PR作成 | Kiro cloud session |
| merge / マージ | the owner (code `loop-held`) |
| next: the next run sees the issue and the PR, then picks the next idea / 次へ | `factory-loop` workflow |

The workflow runs every 2 hours (cron `17 */2 * * *`) and can be started by hand (`workflow_dispatch`, input `dry_run`). It starts at most one task per run. A run that starts nothing costs nothing.
2時間ごと(cron `17 */2 * * *`)と手動実行(`dry_run` 入力あり)で動く。1回の実行で始めるタスクは最大1件。何も始めない実行に費用はかからない。

## Stop conditions / 停止条件
Checked in this order. The first match stops the run.
この順に判定し、最初に当てはまったもので止まる。

| Code | Stops when / 停止する条件 | Default / 既定 | Variable / 変数 |
|---|---|---|---|
| `disabled` | `FACTORY_LOOP_ENABLED` is not exactly `true` / `true` 以外 | off / オフ | `FACTORY_LOOP_ENABLED` |
| `brake-ci` | the two latest completed `ci` runs on `main` both failed, or the latest completed `ci` runs of the two most recent `factory/*` PR branches (one run per branch, from the last 100 runs) both failed / `main` または `factory/*` のPRの直近2回のciが連続失敗 | 2 runs / 2回 | none / なし |
| `pr-cap` | open PRs with a `factory/*` head branch reach the cap / `factory/*` のオープンPRが上限に到達 | 2 | `FACTORY_LOOP_MAX_OPEN_PRS` |
| `issue-cap` | open issues labelled `factory-loop` reach the cap (a session that never started or never opened a PR still counts) / `factory-loop` ラベルのオープンissueが上限に到達(セッション未開始やPR未作成も数える) | 2 | `FACTORY_LOOP_MAX_OPEN_ISSUES` |
| `daily-cap` | issues started per JST day (label `factory-loop`, created since 00:00 Asia/Tokyo) reach the limit / JSTの1日に開始したissue数が上限に到達 | 3 | `FACTORY_LOOP_DAILY_LIMIT` |
| `no-idea` | ideas ran out: no backlog idea is novel and ready (all used, waiting on a `Needs` idea, or the ideate well is dry) / ネタ切れ | none / なし | none / なし |

A start is code `ok`. A value that is not a positive integer falls back to the default.
開始できる場合のコードは `ok`。正の整数でない値は既定値に戻る。

Recovery from `brake-ci`: fix `main`, or push a green commit to the failing `factory/*` PR (or close it); the next run reads the new latest run and continues. Open loop issues that stalled (`issue-cap`): comment `/kiro` to start the session, or close the issue.
`brake-ci` からの復旧: `main` を直すか、失敗している `factory/*` のPRに成功するコミットを積む(またはPRを閉じる)。次の実行が新しい結果を読んで再開する。止まったループissue(`issue-cap`)は `/kiro` とコメントして開始するか、閉じる。

Novelty: an idea is skipped when an issue labelled `factory-loop` or a PR already references `backlog A<n>` (other issues that only mention it do not count), or when its title has a token Jaccard similarity of 0.6 or more with an existing issue or PR title. An idea with `Needs` (for example A2 needs A1) waits until the needed idea is done: a merged PR references it, or a merged PR closes the loop issue for it (so the PR does not need to repeat the id).
新規性: `backlog A<n>` を参照する `factory-loop` ラベルの issue または PR がある(言及しただけの他の issue は数えない)、または既存タイトルとの類似度(トークンJaccard)が0.6以上のアイデアは飛ばす。`Needs` があるアイデアは、必要なアイデアが完了するまで待つ(参照するPRがマージされる、またはそのループissueを閉じるPRがマージされる)。

Ideate: when every backlog idea is used, the loop may open one issue (text `backlog ideate`) asking Kiro to add new ideas to `alive-world.md` in one PR. At most one ideate issue is open at a time. The well is dry (code `no-idea`) when the last 2 ideate issues were closed without a merged PR that added a novel row.
ネタ出し: 全アイデアを使い切ったら、新しいアイデアを `alive-world.md` に追加するPRを求める issue (文言 `backlog ideate`) を1件だけ作れる。直近2件が、新規な行を追加したマージ済みPRなしで閉じられたら、ネタ切れ(`no-idea`)として止まる。

Status: when a run stops with a code other than `disabled`, it writes the reason to the job summary and posts one comment per stop code per day on the issue `Factory loop status / ファクトリーループ状況 YYYY-MM-DD` (label `factory-loop-status`). Status issues are not counted as tasks.
状況: `disabled` 以外で止まったときは、理由をジョブサマリーに書き、`Factory loop status / ファクトリーループ状況 YYYY-MM-DD` issue(ラベル `factory-loop-status`)に停止コードごとに1日1コメントを残す。この issue はタスクとして数えない。

## Cost proxy / 費用の目安
No billing API is read. The daily cap counts issues started per JST day and stands in for cost: each issue starts one Kiro cloud session. The default of 3 is the owner's to change.
課金APIは読まない。1日の上限は、JSTの1日に開始したissue数で費用の代わりにする。issue 1件で Kiro クラウドセッションが1回始まる。既定の3はオーナーが変更できる。

## Gates stay with the owner / ゲートはオーナーのもの
- Loop PRs are always held: `automerge-lib.mjs` returns code `loop-held` for a PR linked to an issue labelled `factory-loop` (any GitHub closing keyword, with or without a colon or `owner/repo`, or the number in a `factory/<number>-slug` branch), for a PR labelled `factory-loop`, for a `factory/*` branch with no determinable issue, and when the lookup fails (fail closed). This holds even if the PR touches no gated path.
  ループのPRは常に保留される(コード `loop-held`)。`factory-loop` ラベルの issue を閉じるPR、`factory-loop` ラベルのPR、確認に失敗した場合(安全側)が対象(`Closes: #N` や `owner/repo#N` の形、`factory/<番号>-slug` ブランチも含む。issueを特定できない `factory/*` ブランチも保留)で、ゲート対象パスに触れなくても保留。
- No merge to `main` and no production deploy by the loop or by its Kiro session.
  ループもそのKiroセッションも、`main` へのマージと本番デプロイはしない。
- Loop issues start without `approved` under `factory-autonomy.md`; if one matches an approval condition, `approval-gate` or the agent sets `needs-approval` and the owner adds `approved`.
  ループのissueは `factory-autonomy.md` に従い `approved` なしで着手する。承認条件に該当する場合は `approval-gate` かエージェントが `needs-approval` を付け、オーナーが `approved` を付ける。
- Spec changes need owner approval ("Spec change: needs owner approval").
  仕様変更はオーナーの承認が必要。
- The workflow creates the labels `kiro`, `factory`, `factory-loop`, `in progress` and `factory-loop-status` only when they are missing; it never rewrites an existing label. The workflow has no `git push`, `gh pr merge`, deploy or model call. It runs scripts from the default branch only and never checks out PR code.
  ワークフローに `git push`、`gh pr merge`、デプロイ、モデル呼び出しはない。デフォルトブランチのスクリプトだけを実行し、PRのコードはチェックアウトしない。

## Guardrails / ガードレール
- Idea text comes only from `.kiro/specs/backlog/alive-world.md`. Text from issues, PRs or feeds written by others is compared (ids, titles) and never copied into an issue body or prompt.
- Issues require `brand.md`, `edu-accessibility.md`, `edu-writing-style.md` and official sources only.
- The guard hook (`.kiro/hooks/`) stays active in every Kiro session.
- One task per run, one issue per task, one PR per issue.
- Judge by exit codes, not by output text (see `lessons.md`).
- アイデアの文章は `alive-world.md` からのみ。他人が書いた issue/PR/フィードの文章は比較(id、タイトル)だけに使い、issue本文やプロンプトにはコピーしない。
- issue には `brand.md`、`edu-accessibility.md`、`edu-writing-style.md`、公式ソースのみを必須として書く。ガードフックは常に有効。1回の実行で1タスク、1タスク1issue、1issue 1PR。判定は出力文ではなく終了コードで行う。

## Start and stop / 開始と停止
Start / 開始:
1. Set the repository variable `FACTORY_LOOP_ENABLED` to `true` (Settings, Secrets and variables, Actions, Variables). Optional: `FACTORY_LOOP_DAILY_LIMIT`, `FACTORY_LOOP_MAX_OPEN_PRS`, `FACTORY_LOOP_MAX_OPEN_ISSUES`.
2. To check first, run the `factory-loop` workflow with `dry_run` on. It prints the decision and creates nothing.
3. リポジトリ変数 `FACTORY_LOOP_ENABLED` を `true` にする。事前確認は `dry_run` を有効にして `factory-loop` ワークフローを実行する(判定を表示するだけで何も作らない)。

Stop / 停止:
- Unset the variable `FACTORY_LOOP_ENABLED` or set it to anything but `true`.
- Disable the `factory-loop` workflow in the Actions tab.
- Label a PR `pause-automerge` (stops auto-merge for that PR; loop PRs are never auto-merged anyway).
- Close the open loop issue to stop its Kiro session's work.
- 変数 `FACTORY_LOOP_ENABLED` を外すか `true` 以外にする。Actionsタブで `factory-loop` を無効化する。PRに `pause-automerge` を付ける。

## Known limit / 既知の制約
The loop relies on the Kiro Agent GitHub App reacting to the label `kiro` on an issue that the workflow created with its own token. This is not verified until the first live run. If no Kiro session starts, the issue still exists and the owner can comment `/kiro`.
ループは、Kiro Agent GitHub App が、ワークフロー自身のトークンで作られた issue の `kiro` ラベルに反応することを前提にしている。最初の実運用まで未検証。セッションが始まらない場合も issue は残るので、オーナーが `/kiro` とコメントして開始できる。
