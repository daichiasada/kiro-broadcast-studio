#!/usr/bin/env bash
# PreToolUse guard for the software factory. Reads the tool call as JSON on stdin.
# Exit 2 = block (stderr goes back to the agent). Exit 0 = allow.
# The checks look at the whole payload, so they do not depend on the exact key names.
payload="$(cat)"
block() { echo "BLOCKED by .kiro/hooks/scripts/guard.sh: $1. This needs the human owner (see .kiro/steering/factory.md, Gates)." >&2; exit 2; }

# Human gates: production, deleting apps or data, rewriting history.
echo "$payload" | grep -Eq 'amplifygen3[^"]*(deploy|promote|rollback)[^"]*(--env[ =]+|-e[ =]+)production' && block "production deploy, promote or rollback"
echo "$payload" | grep -Eq 'amplifygen3[^"]*(app|env|backend|integration)[^"]* (delete|disconnect)' && block "deleting or disconnecting Amplify resources"
echo "$payload" | grep -Eq 'amplifygen3[^"]*local[^"]* destroy' && block "wiping the local database"
echo "$payload" | grep -Eq 'aws[^"]* iam [^"]*(create|attach|put|delete|update)' && block "IAM changes"
echo "$payload" | grep -Eq 'git[^"]* push[^"]*(--force|-f( |"))|git[^"]* reset[^"]* --hard|git[^"]* filter-(branch|repo)|git[^"]* clean[^"]* -[a-z]*f' && block "force push, hard reset or history rewrite"
echo "$payload" | grep -Eq 'rm -[a-zA-Z]*r[a-zA-Z]*f? +(/|~|\$HOME|\.\.?( |"|$))' && block "recursive delete of a broad path"
echo "$payload" | grep -Eiq 'drop (table|schema|database)|truncate table' && block "dropping or truncating data"

# YouTube Terms: never download or re-edit YouTube videos (embed and link instead).
echo "$payload" | grep -Eiq '(yt-dlp|youtube-dl|ytdl|pytube)|ffmpeg[^"]*(youtube\.com|youtu\.be|googlevideo\.com)' && block "downloading YouTube videos (YouTube Terms of Service)"

# Secrets: never read app/.env directly. Use ./scripts/aws.sh, which loads it without printing it.
echo "$payload" | grep -Eq '(cat|less|more|head|tail|grep|rg|sed|awk|cp|mv|base64|xxd|od|strings|open|source|\.) +[^|;&"]*(^|/|[ "])\.env([ "]|$)' && block "reading app/.env"
echo "$payload" | grep -Eq '"(path|file_path|filePath|paths)"[^]]{0,200}\.env"' && block "reading or writing app/.env"
echo "$payload" | grep -Eq '(^|[ "])(printenv|env)( *"|$)|echo [^"]*\$AWS_SECRET' && block "printing environment variables"
exit 0
