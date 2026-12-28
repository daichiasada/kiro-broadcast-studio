#!/usr/bin/env bash
# Starts the software factory. The agents use v3 fields (permissions), so the V3 engine is required.
#   ./factory.sh                      interactive session with factory-lead
#   ./factory.sh "<intent>"           one headless run with factory-lead
#   AGENT=factory-verifier ./factory.sh "<task>"
set -euo pipefail
cd "$(dirname "$0")"
agent="${AGENT:-factory-lead}"
if [ $# -eq 0 ]; then
  exec kiro-cli chat --v3 --trust-workspace --agent "$agent"
fi
exec kiro-cli chat --v3 --no-interactive --trust-workspace --require-mcp-startup --agent "$agent" --trust-tools='read,write,shell,web,subagent,@aws-mcp,@playwright' "$*"
