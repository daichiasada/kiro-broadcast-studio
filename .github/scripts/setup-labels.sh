#!/usr/bin/env bash
# Create or update every label used by the Issue-driven flow (see .kiro/steering/factory.md).
# Run once by a repo admin: bash .github/scripts/setup-labels.sh [owner/repo]
# post-report, confirmed, pause-automerge and daily-report are owned by automerge.mjs / daily-report.mjs and are not defined here.
set -euo pipefail
REPO_ARGS=()
if [ "${1:-}" != "" ]; then REPO_ARGS=(--repo "$1"); fi

label() { gh label create "$1" --color "$2" --description "$3" --force ${REPO_ARGS[@]+"${REPO_ARGS[@]}"}; }

label "factory" "0E8A16" "Factory task / ファクトリーのタスク"
label "needs-approval" "FBCA04" "Matches an approval condition, owner must approve / 承認条件に該当、オーナーの承認待ち"
label "approved" "0E8A16" "Owner approved, agent may proceed / 承認済み、着手してよい"
label "kiro" "5319E7" "Starts the Kiro agent / Kiroエージェントを起動"
label "in progress" "1D76DB" "Agent is working / 作業中"
label "in review" "D93F0B" "Waiting for owner / オーナーの判断・レビュー待ち"
label "needs-comment" "D93F0B" "Kiro stopped, comment /kiro to continue / Kiroが停止、/kiro でコメントして再開"
label "stalled" "B60205" "Kiro stopped or went silent / Kiroが停止または無反応"
label "cost" "B60205" "Gate: cost / ゲート: コスト"
label "permissions" "B60205" "Gate: permissions / ゲート: 権限"
label "brand" "B60205" "Gate: brand / ゲート: ブランド"
label "content-source" "B60205" "Gate: content source / ゲート: コンテンツ元"
label "production" "B60205" "Gate: production / ゲート: 本番"
