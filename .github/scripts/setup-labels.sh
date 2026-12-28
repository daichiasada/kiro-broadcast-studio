#!/usr/bin/env bash
# Create or update every label used by the Issue-driven flow (see .kiro/steering/factory.md).
# Run once by a repo admin: bash .github/scripts/setup-labels.sh [owner/repo]
set -euo pipefail
REPO_ARGS=()
if [ "${1:-}" != "" ]; then REPO_ARGS=(--repo "$1"); fi

label() { gh label create "$1" --color "$2" --description "$3" --force "${REPO_ARGS[@]}"; }

label "factory" "0E8A16" "Factory task / ファクトリーのタスク"
label "needs-approval" "FBCA04" "Owner must approve / オーナーの承認待ち"
label "approved" "0E8A16" "Owner approved, agent may build / 承認済み"
label "kiro" "5319E7" "Starts the Kiro agent / Kiroエージェントを起動"
label "in progress" "1D76DB" "Agent is working / 作業中"
label "in review" "D93F0B" "Waiting for owner / オーナーの判断・レビュー待ち"
label "post-report" "C5DEF5" "Auto-merged, report to read / 自動マージ済み(事後報告)"
label "confirmed" "BFD4F2" "Owner confirmed the report / 報告を確認済み"
label "pause-automerge" "B60205" "Stops auto-merge / 自動マージを止める"
label "daily-report" "EDEDED" "Daily report / 日次レポート"
label "cost" "B60205" "Gate: cost / ゲート: コスト"
label "permissions" "B60205" "Gate: permissions / ゲート: 権限"
label "brand" "B60205" "Gate: brand / ゲート: ブランド"
label "content-source" "B60205" "Gate: content source / ゲート: コンテンツ元"
label "production" "B60205" "Gate: production / ゲート: 本番"
