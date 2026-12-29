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
- Label `needs-approval` means "an approval condition matches, wait for the owner". It is set by the agent, by the `approval-gate` workflow, or by the issue author's checkboxes in the template.
  `needs-approval` は「承認条件に該当、オーナー待ち」。エージェント、`approval-gate`、テンプレートのチェックで付く。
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
