// Thin wrapper around the gh CLI. Arguments are passed as an array (no shell), so values are never interpreted.
import { execFileSync } from 'node:child_process';

export const repo = () => process.env.GITHUB_REPOSITORY;

export function gh(args, input) {
  return execFileSync('gh', args, { encoding: 'utf8', input, maxBuffer: 64 * 1024 * 1024 });
}

export function api(path, { method = 'GET', fields = {}, paginate = false } = {}) {
  const args = ['api', path, '-X', method];
  if (paginate) args.push('--paginate', '--slurp');
  for (const [k, v] of Object.entries(fields)) args.push('-f', `${k}=${v}`);
  const out = gh(args);
  const json = out.trim() === '' ? null : JSON.parse(out);
  return paginate ? json.flat() : json;
}
