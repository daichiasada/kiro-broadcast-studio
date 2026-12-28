#!/usr/bin/env bash
# Runs a command with the variables from app/.env, without exporting them to your shell.
# Example: ./scripts/aws.sh aws sts get-caller-identity
#          ./scripts/aws.sh aws amplifygen3 create --name kiro-broadcast-studio --region ap-northeast-1
set -euo pipefail
cd "$(dirname "$0")/.."
if [ -f .env ]; then
  set -a; . ./.env; set +a
else
  echo "aws.sh: app/.env not found, running without AWS credentials (fine for docs-only MCP; AWS calls will fail)." >&2
fi
export AWS_PAGER=""
exec "$@"
