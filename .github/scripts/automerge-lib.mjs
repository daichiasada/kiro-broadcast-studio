// Pure decision logic for post-report mode (issue #34). No network, no file access.
// The workflow runner (automerge.mjs) gathers the facts and calls decide().

export const DEFAULT_DAILY_LIMIT = 100; // owner decision on issue #34

// Paths that always need the owner (gates in .kiro/steering/factory.md and autonomy.md).
export const GATED_PATH_PREFIXES = [
  '.github/',
  '.kiro/agents/',
  '.kiro/hooks/',
  '.kiro/settings/',
  '.kiro/steering/',
  'app/migrations/',
  // Files that define what "CI is green" means: a PR must not be able to weaken its own check.
  '.githooks/',
  'app/scripts/',
  // Paid-API code (Amazon Bedrock calls): path heuristic for the `cost` gate, which labels alone do not enforce.
  'app/server/',
];
export const GATED_EXACT_PATHS = [
  'AGENTS.md', '.gitleaks.toml', 'amplify.jsonc', 'app/amplify.jsonc',
  'app/package.json', 'app/package-lock.json', 'app/.oxlintrc.json', 'app/playwright.config.ts',
  'app/vite.config.ts', 'app/src/awsServices.ts',
];
// app/tsconfig*.json and any vite/vitest/playwright/oxlint config file directly under app/.
const GATED_PATTERNS = [/^app\/tsconfig[^/]*\.json$/, /^app\/(vite|vitest|playwright)(\.[^/]+)?\.config\.[cm]?[jt]s$/, /^app\/\.?oxlintrc[^/]*$/];

// PR labels that mean a gate applies even when the files look harmless.
export const GATE_LABELS = ['cost', 'permissions', 'brand', 'content-source', 'production'];

export const PAUSE_LABEL = 'pause-automerge';

// Each required PR body section: a code, and heading patterns (English or Japanese).
export const REQUIRED_SECTIONS = [
  { code: 'change', pattern: /\bchange\b|変更/i },
  { code: 'commands', pattern: /commands?\b|コマンド/i },
  { code: 'decisions', pattern: /decisions?\b|既定|決めた/i },
  { code: 'unverified', pattern: /not verified|unverified|未検証/i },
  { code: 'screenshots', pattern: /screenshots?|スクリーンショット/i },
  { code: 'revert', pattern: /revert|戻し/i },
];

const normalize = (p) => String(p).replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');

/** Returns the subset of files that fall under an owner gate. Fails closed on odd paths. */
export function touchesGate(files) {
  return (files ?? []).map(normalize).filter((f) => {
    if (f.split('/').includes('..')) return true;
    if (GATED_EXACT_PATHS.includes(f)) return true;
    if (GATED_PATTERNS.some((re) => re.test(f))) return true;
    return GATED_PATH_PREFIXES.some((prefix) => f.startsWith(prefix));
  });
}

/** Returns the PR labels that are owner gates. */
export function gateLabels(labels) {
  return (labels ?? []).filter((l) => GATE_LABELS.includes(String(l).toLowerCase()));
}

/** Splits a markdown body into { heading, content } sections by heading lines. */
export function parseSections(body) {
  const text = String(body ?? '').replace(/<!--[\s\S]*?-->/g, '');
  const sections = [];
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    const m = /^#{1,6}\s+(.*)$/.exec(line);
    if (m) {
      current = { heading: m[1].trim(), content: '' };
      sections.push(current);
    } else if (current) {
      current.content += `${line}\n`;
    }
  }
  return sections;
}

/** Returns the codes of required sections that are missing or empty. */
export function missingSections(body) {
  const sections = parseSections(body);
  return REQUIRED_SECTIONS.filter(
    ({ pattern }) => !sections.some((s) => pattern.test(s.heading) && s.content.trim() !== ''),
  ).map((s) => s.code);
}

const FAILED = ['failure', 'timed_out'];

/** True when the two latest completed ci runs on main (push or dispatched after an auto-merge) both failed. Input: conclusions, latest first. */
export function ciBrakeOn(recentCiRuns) {
  const runs = recentCiRuns ?? [];
  return runs.length >= 2 && FAILED.includes(runs[0]) && FAILED.includes(runs[1]);
}

export function dailyLimit(env = {}) {
  const n = Number.parseInt(env.AUTOMERGE_DAILY_LIMIT ?? '', 10);
  return Number.isInteger(n) && n > 0 ? n : DEFAULT_DAILY_LIMIT;
}

/**
 * Decide whether a PR may be merged without the owner.
 * pr: { number, draft, body, fromFork }, files: string[], labels: string[],
 * checkRuns: [{ name, conclusion }], e2eOk: boolean, mergedToday: number,
 * recentCiRuns: string[] (latest first), limit: number,
 * loopHeld: boolean (the PR closes a factory-loop issue: agents never merge those)
 * Returns { merge, code, reason } where reason is English / Japanese.
 */
export function decide({ pr = {}, files, labels = [], checkRuns = [], e2eOk = false, mergedToday = 0, recentCiRuns = [], limit = DEFAULT_DAILY_LIMIT, loopHeld = false } = {}) {
  const no = (code, en, ja) => ({ merge: false, code, reason: `${en} / ${ja}` });
  const lower = labels.map((l) => String(l).toLowerCase());

  if (pr.draft) return no('draft', 'Draft PR.', 'ドラフトPRです。');
  if (pr.fromFork) return no('fork', 'PR from a fork: the owner merges.', 'フォークからのPRです。オーナーがマージします。');
  if (lower.includes(PAUSE_LABEL)) return no('paused', `Label ${PAUSE_LABEL} is set.`, `ラベル ${PAUSE_LABEL} が付いています。`);
  if (!files || files.length === 0) return no('no-files', 'No changed files were found.', '変更ファイルが取得できませんでした。');
  const gated = touchesGate(files);
  if (gated.length > 0) {
    return no('gate-path', `Owner gate: touches ${gated.slice(0, 5).join(', ')}.`, `オーナーゲート: ${gated.slice(0, 5).join(', ')} を変更しています。`);
  }
  const gl = gateLabels(labels);
  if (gl.length > 0) return no('gate-label', `Owner gate label: ${gl.join(', ')}.`, `オーナーゲートのラベル: ${gl.join(', ')}。`);
  if (loopHeld) return no('loop-held', 'Factory loop PR: the owner merges.', 'ファクトリーループのPRはオーナーがマージします。');
  const check = checkRuns.find((c) => c.name === 'check');
  if (!check || check.conclusion !== 'success') {
    return no('check', `CI check is not green (${check?.conclusion ?? 'missing'}).`, `CIのcheckが成功していません (${check?.conclusion ?? '未実行'})。`);
  }
  if (!e2eOk) return no('e2e', 'e2e-preview is not green for this commit.', 'このコミットのe2e-previewが成功していません。');
  const missing = missingSections(pr.body);
  if (missing.length > 0) {
    return no('body', `PR body is missing sections: ${missing.join(', ')}.`, `PR本文に必須セクションがありません: ${missing.join(', ')}。`);
  }
  if (ciBrakeOn(recentCiRuns)) {
    return no('brake-ci', 'Brake: the last two ci runs on main failed.', 'ブレーキ: mainの直近2回のciが失敗しています。');
  }
  if (mergedToday >= limit) {
    return no('brake-limit', `Brake: daily limit ${limit} reached (${mergedToday} merged today).`, `ブレーキ: 1日の上限 ${limit} 件に達しました (本日 ${mergedToday} 件)。`);
  }
  return { merge: true, code: 'ok', reason: 'All conditions passed. / すべての条件を満たしました。' };
}

/** JST (Asia/Tokyo, UTC+9) day helpers. Dates are 'YYYY-MM-DD'. */
export function jstDate(date) {
  return new Date(date.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}
/** ISO timestamp without milliseconds, as the search API expects. */
export const searchTime = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
export function jstDayStartMs(day) {
  return Date.parse(`${day}T00:00:00+09:00`);
}

/**
 * Issue numbers a PR is linked to: every GitHub closing keyword form (close/closes/closed, fix/fixes/fixed,
 * resolve/resolves/resolved, optional colon, optional owner/repo before #N) plus the number in a
 * `factory/<number>-slug` head branch.
 */
export function linkedIssueNumbers({ body = '', headRef = '' } = {}) {
  const numbers = new Set();
  const re = /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s*:?\s+(?:[\w.-]+\/[\w.-]+)?#(\d+)/gi;
  for (const m of String(body ?? '').matchAll(re)) numbers.add(Number(m[1]));
  const branch = /^factory\/(\d+)(?:-|$)/.exec(String(headRef ?? ''));
  if (branch) numbers.add(Number(branch[1]));
  return [...numbers];
}

/**
 * True when the PR belongs to the factory loop and the owner must merge it. Fails closed: a failed lookup holds
 * the PR, and so does a factory/* branch whose linked issue cannot be determined.
 * pr: { labels: string[], body, headRef }, issueLabels(n): label names of issue n (may throw).
 */
export function isLoopHeldPr({ labels = [], body = '', headRef = '' } = {}, issueLabels) {
  try {
    if ((labels ?? []).some((l) => String(l) === 'factory-loop')) return true;
    const numbers = linkedIssueNumbers({ body, headRef });
    if (numbers.length === 0) return String(headRef ?? '').startsWith('factory/');
    return numbers.some((n) => issueLabels(n).includes('factory-loop'));
  } catch {
    return true;
  }
}
