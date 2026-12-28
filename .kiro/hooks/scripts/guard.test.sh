#!/usr/bin/env bash
# Run: bash .kiro/hooks/scripts/guard.test.sh   (expects every line to say ok)
cd "$(dirname "$0")/../../.."
fail=0
t() { local want=$1; shift; printf '%s' "$*" | bash .kiro/hooks/scripts/guard.sh >/dev/null 2>&1; local got=$?
  if [ "$got" = "$want" ]; then echo "ok   $want $(echo "$*" | cut -c1-90)"; else echo "FAIL want $want got $got: $*"; fail=1; fi; }
c() { printf '{"tool_name":"execute_bash","tool_input":{"command":"%s"}}' "$1"; }
for cmd in './scripts/aws.sh aws amplifygen3 deploy --env production' 'aws amplifygen3 deploy -e production' \
  'aws amplifygen3 app delete --app kiro-broadcast-studio --yes' 'aws amplifygen3 local destroy' 'git push --force origin main' \
  'git reset --hard HEAD~3' 'yt-dlp https://youtu.be/iOIS1OZLkI0' 'ffmpeg -i https://www.youtube.com/watch?v=x out.mp4' 'cat app/.env' 'grep SECRET .env' 'printenv' 'rm -rf ~' 'aws iam attach-user-policy --user-name x'; do t 2 "$(c "$cmd")"; done
t 2 '{"tool_name":"read","tool_input":{"path":"/repo/app/.env"}}'
for cmd in './scripts/aws.sh aws amplifygen3 deploy --env preview' 'cd app && npm run check' 'cat app/.env.example' 'git push origin main' \
  'rm -rf app/e2e-results' 'aws amplifygen3 logs get --env production' 'env BEDROCK_REGION=ap-northeast-1 node server/index.mjs' 'cd media && npx remotion render src/index.ts Hello out/hello.mp4' 'ffmpeg -i out/a.mp4 -c copy out/b.mp4'; do t 0 "$(c "$cmd")"; done
t 0 '{"tool_name":"write","tool_input":{"path":"README.md","content":"Keep keys in app/.env (ignored by Git)."}}'
exit $fail
