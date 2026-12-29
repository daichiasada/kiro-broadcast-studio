// Thin wrapper around the gh CLI. Arguments are passed as an array (no shell), so values are never interpreted.
import { execFileSync } from 'node:child_process';

export const repo = () => process.env.GITHUB_REPOSITORY;

/** env (optional) replaces the process environment for this one call, e.g. to use another token. */
export function gh(args, input, env) {
  return execFileSync('gh', args, { encoding: 'utf8', input, maxBuffer: 64 * 1024 * 1024, ...(env ? { env } : {}) });
}

export function api(path, { method = 'GET', fields = {}, paginate = false } = {}) {
  const args = ['api', path, '-X', method];
  if (paginate) args.push('--paginate', '--slurp');
  for (const [k, v] of Object.entries(fields)) args.push('-f', `${k}=${v}`);
  const out = gh(args);
  const json = out.trim() === '' ? null : JSON.parse(out);
  return paginate ? json.flat() : json;
}

/** Runs a search/issues query across all pages (the API caps one page at 100 and the search at 1000 results). */
export function searchIssues(q) {
  const pages = api(`search/issues?q=${encodeURIComponent(q)}&per_page=100`, { paginate: true });
  return pages.flatMap((p) => p.items ?? []);
}
