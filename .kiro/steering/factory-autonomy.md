# Factory autonomy: start without approval / ファクトリーの自律着手

This file adds rules. It does not replace `factory.md`, `autonomy.md`, `factory-loop.md` or `AGENTS.md`. Logic: `.github/scripts/approval-lib.mjs` (decisions), `.github/scripts/approval-gate.mjs` (runner), `.github/workflows/approval-gate.yml` (trigger).
ルールを足すファイルで、`factory.md`、`autonomy.md`、`factory-loop.md`、`AGENTS.md` を置き換えない。

## Policy / 方針
Kiro starts on any issue labelled `kiro` without waiting for `approved`. Owner approval is required before work only when the issue, or the work it turns into, matches one of 5 conditions. Everything else starts at once.
`kiro` ラベルのIssueは `approved` を待たずに着手する。次の5条件のどれかに該当するときだけ、着手前にオーナーの承認が必要。それ以外はすぐ始める。

## The 5 conditions / 5つの承認条件
| # | Condition / 条件 | Examples that need approval / 承認が必要な例 | Does not need approval / 承認不要の例 |
|---|---|---|---|
| 1 | Creating new AWS resources / 新しいAWSリソースの作成 | new S3 bucket, DynamoDB table, Lambda, CloudFront, IAM role, new Bedrock or Polly use / AWSリソースを追加 | editing code that uses existing resources / 既存リソースを使うコードの修正 |
| 2 | Changes that incur cost or billing / 費用・課金が発生する変更 | paid API, plan upgrade, provisioned capacity / 有料API、課金 | CSS, copy, tests / 見た目、文言、テスト |
| 3 | Deleting data or resources / データやリソースの削除 | drop a table, delete a bucket or app / テーブルやバケットの削除 | deleting a git branch, removing unused CSS or code / Gitブランチや不要コードの削除 |
| 4 | Changing production data / 本番データの変更 | migration against production, backfill, UPDATE or DELETE on prod / 本番DBの更新 | local or preview data, fixtures / ローカルやプレビューのデータ |
| 5 | Authentication or authorization changes / 認証・認可の変更 | login, Cognito, IAM policy, OAuth, API keys / ログイン、権限 | design tokens, UI labels / デザイントークン、UI文言 |

Visual or UI changes (props, tiles, layout), copy, tests, refactors and docs never need approval.
見た目・UIの変更(小物、タイル、レイアウト)、文言、テスト、リファクタリング、ドキュメントは承認不要。

## The checkable rule / 確認できるルール
- Label `needs-approval` means "an approval condition matches, wait for the owner". It is set by the agent, by the `approval-gate` workflow, or by the issue author's ticked checkboxes in the template (unticked boxes and the template's boilerplate are ignored by `approval-gate`).
  `needs-approval` は「承認条件に該当、オーナー待ち」。エージェント、`approval-gate`、テンプレートでチェックされた項目で付く(未チェックの項目とテンプレートの定型文は `approval-gate` が無視する)。
- Label `approved` clears it: the owner adds `approved`, the agent proceeds, and `approval-gate` removes `needs-approval`.
  オーナーが `approved` を付けるとエージェントが進め、`approval-gate` が `needs-approval` を外す。
- `approval-gate` runs when an issue labelled `kiro` or `factory` is opened, edited or labelled. It matches keywords (EN and JA) in the title and body, ignoring code fences and HTML comments, and posts one bilingual comment with the marker `<!-- approval-gate:required -->`. It is a safety net: a workflow cannot stop a session that already started on the `kiro` label, so the agent also applies the rule from `AGENTS.md` before it works and again when its plan changes.
  `approval-gate` はタイトルと本文のキーワード(英日)で判定する安全網。すでに始まったセッションは止められないため、エージェント自身も `AGENTS.md` のルールを作業前と計画変更時に適用する。
- Factory-loop issues (`kiro`, `factory`, `factory-loop`) follow the same rule; `approval-gate` handles matches, so they carry no extra label.
  ファクトリーループのIssueも同じルール。該当は `approval-gate` が処理するので追加ラベルはない。

## False positives / 誤検知
Keyword matching over-reports on purpose. If an issue is flagged but is harmless, the owner adds `approved`; nothing else is needed.
キーワード判定は多めに拾う。無害なIssueが該当扱いになったら、オーナーが `approved` を付ければよい。

## Relation to other gates / 他のゲートとの関係
- Path gates in `autonomy.md` are unchanged: a PR that touches a gated path is still merged by the owner.
  `autonomy.md` のパスゲートは変更なし。ゲート対象パスに触れるPRはオーナーがマージする。
- Merging to `main` stays under `autonomy.md` and `factory.md`. This policy only decides when work may start.
  `main` へのマージは従来どおり。このポリシーは着手の可否だけを決める。

## Per-feature report / 機能ごとの報告
When a PR is merged, the `feature-report` workflow posts one comment on each linked Issue: what was added (the "Change" section of the PR), the PR link, and up to 3 screenshots from the PR's Screenshots section. Logic: `.github/scripts/feature-report-lib.mjs`.
PRがマージされると `feature-report` が、リンクされた各Issueに1件コメントを書く。内容は追加したこと(PRの「変更内容」)、PRリンク、PRのスクリーンショット欄の画像(最大3枚)。
- A PR with `Closes #N` (or a `factory/N-...` branch) gets "Feature merged"; a PR with only `Refs #N` gets "Spec PR merged" and does not close the Issue. / `Closes #N` は「機能を追加しました」、`Refs #N` のみは「仕様PRがマージされました」。
- Idempotent: a hidden marker `<!-- feature-report:pr-N -->` per PR. Forward-only: PRs merged before `REPORT_SINCE` (default 2026-12-29T11:00:00Z) are never reported. Runs on `pull_request` closed (not `pull_request_target`, which public repos block by default) and every 15 minutes, because merges by `automerge` use `github.token` and fire no event. Variable `REPORT_LOOKBACK_HOURS` (default 48) sets the scan window. / PRごとの隠しマーカーで1回だけ。automerge のマージはイベントを起こさないため15分ごとにも走る。
- Only `github.com` and `*.githubusercontent.com` images are embedded, `@` mentions are neutralized, and PR text never reaches a shell. / 画像は GitHub のホストだけ、`@` は通知されないよう無効化、PR本文はシェルに渡さない。

## Stall watch / 停止の監視
The `stall-watch` workflow runs every 15 minutes (`.github/scripts/stall-watch-lib.mjs` has the rules). / `stall-watch` は15分ごとに動く。
- It looks at open Issues labelled `in progress` (skipping `needs-comment` and `in review`). Activity is a comment or event by anyone except `github-actions[bot]` (this workflow's own comments and labels never count), or an update of an open linked PR. / `in progress` のIssueを見る。`github-actions[bot]` 以外のコメント・イベントとリンク先PRの更新だけが動きとして数えられる。
- After `STALL_WATCH_MINUTES` without activity (variable, default 45, minimum 15) it adds the label `stalled` and posts a comment starting with `/kiro`, up to `STALL_WATCH_MAX_RETRIES` times (variable, default 2, minimum 0), one per threshold. / 動きがない状態が閾値(既定45分)を超えるとラベル `stalled` を付け、`/kiro` で始まるコメントを最大 `STALL_WATCH_MAX_RETRIES` 回(既定2)投稿する。
- When retries are used up and another threshold passes, it posts one escalation comment that mentions the owner. The daily report lists escalated Issues under "止まっているIssue / Stalled issues". / 再開が尽きてさらに閾値を過ぎると、オーナーへのメンション付きコメントを1回投稿し、日次報告に載せる。
- Real activity after its last comment removes `stalled` and resets the attempts. `kiro-status` leaves `stalled` Issues alone. / 本物の動きがあれば `stalled` を外し、回数をリセットする。
- Limitation (unconfirmed): a `/kiro` comment posted with the Actions token received no reply from the Kiro app in a test, possibly because the app ignores bot-authored comments. The optional repository secret `STALL_WATCH_TOKEN` (the owner's fine-grained personal access token, limited to this repository with Issues read and write, passed to the stall-watch step only) makes the comment come from the owner. `stall-watch` skips Issues labelled `needs-approval` (without `approved`). Without it, the owner escalation is the fallback: comment `/kiro` or restart the session from app.kiro.dev. / 制限(未確認): Actionsのトークンで投稿した `/kiro` に、テストではKiroアプリが反応しなかった(ボットのコメントを無視する可能性)。任意のシークレット `STALL_WATCH_TOKEN`(オーナーのPAT。このリポジトリ限定でIssuesの読み書きのみのfine-grained tokenにし、stall-watchのステップにだけ渡す)を設定するとオーナー名義で投稿される。なければオーナーへのエスカレーションが代替手段で、`/kiro` とコメントするか app.kiro.dev から再開する。
