#!/usr/bin/env bash
# Runs a command with the variables from app/.env, without exporting them to your shell.
# Example: ./scripts/aws.sh aws sts get-caller-identity
#          ./scripts/aws.sh aws amplifygen3 create --name kiro-broadcast-studio --region ap-northeast-1
set -euo pipefail
cd "$(dirname "$0")/.."
if [ ! -f .env ]; then echo "app/.env not found. Copy .env.example to .env and fill it in." >&2; exit 1; fi
set -a; . ./.env; set +a
export AWS_PAGER=""
exec "$@"
