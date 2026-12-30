# QA level: how many questions agents ask / QAレベル: エージェントがオーナーに確認する量

Added by issue #15. This file adds rules. It does not replace `factory.md` or `AGENTS.md`.
Issue #15 で追加。`factory.md` と `AGENTS.md` を置き換えず、ルールを足すもの。

## Current level / 現在のレベル
level: autopilot

This is the single source of the current level. Changing it is a PR. `.kiro/steering/` is an owner-gate path, so the change needs owner review.
現在のレベルはこの1行だけ。変更はPRで行う。`.kiro/steering/` はオーナーゲートのパスなので、変更にはオーナーのレビューが必要。

## Levels / レベル
- `strict`: ask every open question. / 未決の質問はすべて確認する。
- `normal`: ask gates and irreversible or hard-to-revert choices. For anything else, proceed with the recommended default. / ゲートと、取り消せない・戻しにくい選択は確認する。それ以外は推奨案で進める。
- `autopilot`: ask only gates. / ゲートだけ確認する。

## Rule / ルール
- A question that is not a gate and has a recommended default is not asked at `normal` or `autopilot`. Proceed with the default.
  ゲートではなく、推奨案がある質問は、`normal` と `autopilot` では聞かずに推奨案で進める。
- A question with no sensible default is asked at every level.
  妥当な既定値がない質問は、どのレベルでも確認する。
- Unclear acceptance criteria still stop work (`factory.md`, The loop, step 1). This is not a question about a default.
  受け入れ基準が不明確なときは、レベルに関係なく作業を止める。

## Gates / ゲート
Gates are asked at every level. The list is in `## Gates` of `.kiro/steering/factory.md`. It is not copied here. If the lists differ, `factory.md` wins.
ゲートはどのレベルでも確認する。一覧は `factory.md` の `## Gates` にあり、ここには写さない。食い違う場合は `factory.md` が優先。

## Issue label override / Issueラベルによる上書き
Labels `qa:strict`, `qa:normal` and `qa:autopilot` on an issue override the level in this file for that issue only.
Issueに `qa:strict`、`qa:normal`、`qa:autopilot` のラベルがあると、そのIssueに限りこのファイルのレベルを上書きする。
- A label can never skip a gate. / ラベルでゲートは省略できない。
- If several `qa:` labels are set, the strictest wins (`strict` > `normal` > `autopilot`). / 複数あるときは最も厳しいものを使う。

## Record / 記録
Every decision taken without asking is listed in the PR body under the existing section `Decisions taken with defaults / 既定値で決めたこと` (required by automerge; do not rename it). For each one, write the question, the default chosen and the alternatives. The wording `Decided with the default / 推奨案で決定` may also be used.
質問せずに決めたことは、すべてPR本文の既存セクション `Decisions taken with defaults / 既定値で決めたこと` に書く(automergeの必須セクション。名前は変えない)。質問、選んだ既定値、他の選択肢を書く。`Decided with the default / 推奨案で決定` という表現も使ってよい。
