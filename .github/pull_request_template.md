## 変更内容 / Change
<!-- One task per PR. Link the issue with "Closes #123" on the implementation PR (merging closes it); use "Refs #123" on a spec PR / 実装PRに "Closes #123"、仕様PRには "Refs #123" / 1タスク1PR -->

## 実行したコマンドと結果 / Commands run and results
<!-- Real exit codes, not guesses / 実際の終了コード -->
- [ ] `cd app && npm run check` (exit code)
- [ ] `npm run secrets`
- [ ] e2e on the PR preview (Amplify posts the URL) / プレビューでのe2e
- [ ] UI change: before/after screenshots comment from the `pr-screenshots` workflow (not needed for docs-only or backend-only PRs) / UI変更: `pr-screenshots` ワークフローのBefore/After画像コメント(docsのみ・バックエンドのみは不要)
- [ ] Spec updated (requirement, design, task ticked) / 仕様の更新

## 既定値で決めたこと / Decisions taken with defaults
<!-- What you decided without asking, and why. Write "none" if nothing. / 聞かずに決めたこととその理由。なければ none -->

## 未検証 / Not verified
<!-- Write "none" if everything was verified. / すべて検証済みなら none -->

## スクリーンショット / Screenshots (#33)
<!-- Attach screenshots for UI changes, or write "N/A". Images uploaded to GitHub are copied into the report on the Issue after merge / UI変更なら添付、なければ N/A。GitHubにアップロードした画像はマージ後にIssueの報告へコピーされます -->

## 戻し方 / How to revert
<!-- e.g. open a `git revert` PR for this PR's merge commit / 例: このPRのマージコミットを `git revert` するPR -->

## 触れたゲート / Gates touched
<!-- none, or: scope / paid API / migration / agents-hooks-CI / brand -->

---
Merging this PR deploys `main` to production. / このPRのマージで `main` が本番にデプロイされます。

- Gated PRs (touching `.github/`, `.kiro/agents|hooks|settings|steering/`, `app/migrations/`, `AGENTS.md`, production config, or labelled `cost` `permissions` `brand` `content-source` `production`): the owner reviews and merges. ゲート対象のPRはオーナーがレビューしてマージします。
- Other PRs: auto-merged when CI `check` and `e2e-preview` pass and all sections above are filled (post-report mode, see `.kiro/steering/autonomy.md`). Add the label `pause-automerge` to stop it. それ以外のPRはCIとe2eが通り、上の必須セクションが埋まっていれば自動マージされます(事後報告)。止めるにはラベル `pause-automerge`。
