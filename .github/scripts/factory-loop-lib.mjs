// Pure decision logic for the factory loop (issue #6, "Kiro is alive"). No network, no file access.
// The runner (factory-loop.mjs) gathers the facts and calls decideLoop().
// Rule: idea text comes only from the repo's own backlog file. Text written by others (issues, PRs) is only
// compared (ids, titles), never copied into a new issue.
import { ciBrakeOn, linkedIssueNumbers } from './automerge-lib.mjs';

export const DEFAULT_LOOP_DAILY_LIMIT = 3;
export const DEFAULT_LOOP_MAX_OPEN_PRS = 2;
export const DEFAULT_LOOP_MAX_OPEN_ISSUES = 2;
export const LOOP_LABEL = 'factory-loop';
export const LOOP_LABELS = ['kiro', 'factory', LOOP_LABEL];
export const NOVELTY_THRESHOLD = 0.6;
export const IDEATE_MARKER = 'backlog ideate';

// ---------- backlog parsing ----------

/** Parses the backlog table and the per-idea sections of alive-world.md. */
export function parseBacklog(markdown) {
  const text = String(markdown ?? '');
  const lines = text.split(/\r?\n/);
  const ideas = [];
  for (const line of lines) {
    const cells = line.split('|').map((c) => c.trim());
    // A table row looks like: '', 'A1', 'title', 'S', 'R15', ''
    if (cells.length < 5 || !/^A\d+$/.test(cells[1])) continue;
    ideas.push({
      id: cells[1],
      title: cells[2],
      effort: cells[3],
      needs: cells[4].split(',').map((n) => n.trim()).filter(Boolean),
      intent: '',
      criteria: '',
    });
  }
  // Per-idea sections: '## A1 Title' then '- What the visitor sees: ...' and '- Rough criteria: ...'.
  let current = null;
  for (const line of lines) {
    const h = /^##\s+(A\d+)\b/.exec(line);
    if (h) {
      current = ideas.find((i) => i.id === h[1]) ?? null;
      continue;
    }
    if (!current) continue;
    const see = /^-\s+What the visitor(?:\s+\(or owner\))?\s+(?:sees|gets):\s*(.*)$/.exec(line);
    if (see) current.intent = see[1].trim();
    const crit = /^-\s+Rough criteria:\s*(.*)$/.exec(line);
    if (crit) current.criteria = crit[1].trim();
  }
  return ideas;
}

// ---------- novelty ----------

export function normalizeTitle(title) {
  return String(title ?? '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/** Token Jaccard similarity of two titles, 0..1. */
export function similarity(a, b) {
  const sa = new Set(normalizeTitle(a));
  const sb = new Set(normalizeTitle(b));
  if (sa.size === 0 || sb.size === 0) return 0;
  let both = 0;
  for (const t of sa) if (sb.has(t)) both += 1;
  return both / (sa.size + sb.size - both);
}

/** True when the candidate is not a near-duplicate of any known title. */
export function isNovel(candidate, knownTitles = [], threshold = NOVELTY_THRESHOLD) {
  return !(knownTitles ?? []).some((k) => similarity(candidate, k) >= threshold);
}

// ---------- picking ----------

const refRegex = (id) => new RegExp(`backlog\\s+${id}(?!\\d)`, 'i');
const labelName = (l) => (typeof l === 'string' ? l : l?.name);
export const hasLabel = (item, name) => (item?.labels ?? []).some((l) => labelName(l) === name);
const referencedBy = (id, items) => (items ?? []).some((i) => refRegex(id).test(`${i.title ?? ''}\n${i.body ?? ''}`));

/**
 * Ideas not yet used: no loop issue or PR references 'backlog A<n>' and no existing title is a near-duplicate.
 * Only issues labelled factory-loop count as references, so a discussion issue that mentions an id does not use it up.
 */
export function remainingIdeas({ ideas = [], issues = [], prs = [] } = {}) {
  const loopIssues = issues.filter((i) => hasLabel(i, LOOP_LABEL));
  const refs = [...loopIssues, ...prs];
  const titles = [...issues, ...prs].map((i) => i.title ?? '');
  return ideas.filter((idea) => !referencedBy(idea.id, refs) && isNovel(idea.title, titles));
}

/**
 * An idea is done when a merged PR references it, or when a loop issue for it was closed by a merged PR
 * (the PR links the issue; the issue carries 'backlog A<n>'). The second path needs no wording from the PR.
 */
export function doneIdeaIds({ ideas = [], issues = [], prs = [] } = {}) {
  const merged = prs.filter((p) => p.merged);
  const closedByMerge = new Set(merged.flatMap((p) => linkedIssueNumbers({ body: p.body, headRef: p.head?.ref })));
  const doneLoopIssues = issues.filter((i) => hasLabel(i, LOOP_LABEL) && closedByMerge.has(i.number));
  return new Set(ideas.filter((idea) => referencedBy(idea.id, merged) || referencedBy(idea.id, doneLoopIssues)).map((i) => i.id));
}

/** The first unused idea whose A<n> dependencies are done, else null. */
export function pickNextIdea({ ideas = [], issues = [], prs = [] } = {}) {
  const done = doneIdeaIds({ ideas, issues, prs });
  return remainingIdeas({ ideas, issues, prs }).find((idea) => (idea.needs ?? []).filter((n) => /^A\d+$/.test(n)).every((n) => done.has(n))) ?? null;
}

/** Loop issues created at or after dayStartMs (JST day start). Status issues are excluded by the caller. */
export const countStartedToday = (issues, dayStartMs) =>
  (issues ?? []).filter((i) => hasLabel(i, LOOP_LABEL) && Date.parse(i.created_at) >= dayStartMs).length;

/** Loop issues that are still open (no PR yet, or a PR not yet merged). */
export const countOpenLoopIssues = (issues) => (issues ?? []).filter((i) => i.state === 'open' && hasLabel(i, LOOP_LABEL)).length;

/** One conclusion per factory/* PR branch (its latest run), latest first, so two pushes to one PR are one signal. */
export function loopPrCiConclusions(runs = [], count = 2) {
  const seen = new Set();
  const out = [];
  for (const r of runs) {
    const branch = String(r.head_branch ?? '');
    if (!branch.startsWith('factory/') || r.conclusion === 'cancelled' || r.conclusion === 'skipped' || seen.has(branch)) continue;
    seen.add(branch);
    out.push(r.conclusion);
    if (out.length === count) break;
  }
  return out;
}

// ---------- limits and decision ----------

function posInt(raw, fallback) {
  const n = Number.parseInt(raw ?? '', 10);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export function loopLimits(env = {}) {
  return {
    daily: posInt(env.FACTORY_LOOP_DAILY_LIMIT, DEFAULT_LOOP_DAILY_LIMIT),
    maxOpenPrs: posInt(env.FACTORY_LOOP_MAX_OPEN_PRS, DEFAULT_LOOP_MAX_OPEN_PRS),
    maxOpenIssues: posInt(env.FACTORY_LOOP_MAX_OPEN_ISSUES, DEFAULT_LOOP_MAX_OPEN_ISSUES),
  };
}

/** The loop is on only when FACTORY_LOOP_ENABLED is exactly 'true'. */
export const loopEnabled = (env = {}) => env.FACTORY_LOOP_ENABLED === 'true';

/**
 * Decide whether to start one task.
 * enabled: boolean, startedToday: number, openLoopPrs: number, openLoopIssues: number (open factory-loop issues),
 * recentCiRuns: conclusions of ci on main (latest first),
 * recentLoopPrCiRuns: conclusions of the latest completed ci runs of factory/* PRs (latest first),
 * idea: the idea to start or null, limits: { daily, maxOpenPrs, maxOpenIssues }.
 * Returns { start, code, reason } where reason is English / Japanese.
 */
export function decideLoop({
  enabled = false, startedToday = 0, openLoopPrs = 0, openLoopIssues = 0, recentCiRuns = [], recentLoopPrCiRuns = [], idea = null,
  limits = loopLimits(),
} = {}) {
  const no = (code, en, ja) => ({ start: false, code, reason: `${en} / ${ja}` });
  if (!enabled) {
    return no('disabled', 'Factory loop is off (set the variable FACTORY_LOOP_ENABLED to true).', 'ファクトリーループはオフです(変数 FACTORY_LOOP_ENABLED を true にすると有効になります)。');
  }
  if (ciBrakeOn(recentCiRuns)) {
    return no('brake-ci', 'Brake: the last two ci runs on main failed.', 'ブレーキ: mainの直近2回のciが失敗しています。');
  }
  if (ciBrakeOn(recentLoopPrCiRuns)) {
    return no('brake-ci', 'Brake: the last two ci runs of factory/* PRs failed.', 'ブレーキ: factory/* のPRの直近2回のciが失敗しています。');
  }
  if (openLoopPrs >= limits.maxOpenPrs) {
    return no('pr-cap', `Open PR cap ${limits.maxOpenPrs} reached (${openLoopPrs} open factory/* PRs).`, `オープンPRの上限 ${limits.maxOpenPrs} 件に達しました (factory/* のPR ${openLoopPrs} 件)。`);
  }
  if (openLoopIssues >= limits.maxOpenIssues) {
    return no('issue-cap', `Open loop issue cap ${limits.maxOpenIssues} reached (${openLoopIssues} open factory-loop issues). Close or finish them to continue.`, `オープンなループissueの上限 ${limits.maxOpenIssues} 件に達しました (${openLoopIssues} 件)。続けるには閉じるか完了させてください。`);
  }
  if (startedToday >= limits.daily) {
    return no('daily-cap', `Daily limit ${limits.daily} reached (${startedToday} started today).`, `1日の上限 ${limits.daily} 件に達しました (本日 ${startedToday} 件)。`);
  }
  if (!idea) {
    return no('no-idea', 'No novel idea is ready (all used, waiting on dependencies, or the well is dry).', '新しいアイデアがありません(使い切った、依存待ち、またはネタ切れ)。');
  }
  return { start: true, code: 'ok', reason: `Starting ${idea.id ?? 'ideate'}. / ${idea.id ?? 'ideate'} を開始します。` };
}

// ---------- ideate ----------

/** Rows (title only) added to the backlog table by a diff patch of alive-world.md. */
export function addedRowTitles(patch) {
  return String(patch ?? '').split(/\r?\n/)
    .filter((l) => l.startsWith('+') && !l.startsWith('+++'))
    .map((l) => l.slice(1).split('|').map((c) => c.trim()))
    .filter((c) => c.length >= 5 && /^A\d+$/.test(c[1]))
    .map((c) => c[2]);
}

/** True when the patch added at least one row that is novel against the other known titles. */
export function addedNovelRow(patch, knownTitles = []) {
  const added = addedRowTitles(patch);
  const known = (knownTitles ?? []).filter((k) => !added.some((a) => similarity(a, k) === 1));
  return added.some((t) => isNovel(t, known));
}

/**
 * ideateIssues: latest first, each { state: 'open'|'closed', fruitful: boolean } where fruitful means a merged PR
 * added a row that passed isNovel(). Allowed when none is open and the last 2 were not both fruitless.
 */
export function ideateAllowed({ ideateIssues = [] } = {}) {
  if (ideateIssues.some((i) => i.state === 'open')) return false;
  const lastTwo = ideateIssues.slice(0, 2);
  return !(lastTwo.length === 2 && lastTwo.every((i) => !i.fruitful));
}

/**
 * Builds the ideateAllowed() input from issues and PRs. fetchBacklogPatch(prNumber) returns the diff patch of
 * the backlog file in that PR (or undefined) and may throw (counted as fruitless).
 */
export function ideateHistory({ issues = [], prs = [], backlogTitles = [], fetchBacklogPatch, warn = () => {} } = {}) {
  const knownOther = [...issues, ...prs].map((i) => i.title ?? '');
  const ideate = issues
    .filter((i) => hasLabel(i, LOOP_LABEL) && String(i.body ?? '').includes(IDEATE_MARKER))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  return ideate.map((issue, idx) => {
    if (issue.state === 'open') return { state: 'open', fruitful: false };
    if (idx >= 2) return { state: 'closed', fruitful: false }; // only the latest two matter
    const closing = prs.find((p) => p.merged && linkedIssueNumbers({ body: p.body, headRef: p.head?.ref }).includes(issue.number));
    if (!closing) return { state: 'closed', fruitful: false };
    try {
      const patch = fetchBacklogPatch(closing.number);
      return { state: 'closed', fruitful: Boolean(patch && addedNovelRow(patch, [...backlogTitles, ...knownOther])) };
    } catch (err) {
      warn(`ideate history lookup failed (counted as fruitless): ${String(err.message).split('\n')[0]}`);
      return { state: 'closed', fruitful: false };
    }
  });
}

// ---------- issue text ----------

const FIXED_NOTE = [
  '- One task, one PR. Branch `factory/<issue-number>-<short-slug>`. / 1タスク1PR。ブランチ名は `factory/<issue番号>-<短いスラッグ>`。',
  '- A new requirement is a spec change: add it to `.kiro/specs/` first and mark it "Spec change: needs owner approval". / 新しい要件は仕様変更です。先に `.kiro/specs/` に追加し「Spec change: needs owner approval」と明記してください。',
  '- Do not merge. Do not deploy to production. The owner merges. / マージしない。本番デプロイしない。マージはオーナーが行います。',
  '- Follow `.kiro/steering/brand.md`, `edu-accessibility.md` and `edu-writing-style.md`. Use official sources only. / `brand.md`、`edu-accessibility.md`、`edu-writing-style.md` に従い、公式ソースのみを使ってください。',
  '- Use the PR template sections and write `Closes #<this issue>` in the PR body. / PRテンプレートの各セクションを書き、本文に `Closes #<このissue>` を入れてください。',
].join('\n');

/** Splits 'WHEN ... THEN ...' style criteria text into one EARS line per sentence. */
function earsLines(criteria) {
  const sentences = String(criteria ?? '').split(/(?<=\.)\s+/).map((s) => s.trim()).filter(Boolean);
  return sentences.map((s, i) => `${i + 1}. ${s}`).join('\n');
}

/** Builds the bilingual factory issue for one backlog idea. Idea text is copied from the repo's backlog file only. */
export function buildIssue(idea) {
  const title = `Kiro is alive: ${idea.id} ${idea.title} / Kiroが生きている世界: ${idea.id} ${idea.title}`;
  const body = [
    `## Intent / 目的`,
    `Backlog idea ${idea.id} (effort ${idea.effort}) from \`.kiro/specs/backlog/alive-world.md\`. Part of issue #6 "Kiro is alive".`,
    `\`.kiro/specs/backlog/alive-world.md\` のバックログ案 ${idea.id} (規模 ${idea.effort})。issue #6「Kiro is alive」の一部です。`,
    '',
    `${idea.title}: ${idea.intent}`,
    '',
    `## Acceptance criteria (EARS) / 受け入れ基準`,
    earsLines(idea.criteria) || '(see the backlog section / バックログの該当セクションを参照)',
    '',
    `## Spec reference / 仕様参照`,
    `backlog ${idea.id}`,
    '',
    `## Rules / ルール`,
    FIXED_NOTE,
    '',
    '_Created by the factory loop. / ファクトリーループが作成しました。_',
  ].join('\n');
  return { title, body, labels: [...LOOP_LABELS] };
}

/** Builds the issue that asks Kiro to propose new backlog ideas. Spec change: the owner approves. */
export function buildIdeateIssue() {
  const title = 'Kiro is alive: propose new ideas / Kiroが生きている世界: 新しいアイデアの提案';
  const body = [
    `## Intent / 目的`,
    `Every idea in \`.kiro/specs/backlog/alive-world.md\` is used. Propose new ideas that make the Kiros feel more alive, as new rows and sections in that file, in one PR.`,
    `\`.kiro/specs/backlog/alive-world.md\` のアイデアをすべて使い切りました。Kiroたちがもっと生きているように感じられる新しいアイデアを、同ファイルの新しい行とセクションとして1つのPRで提案してください。`,
    '',
    `## Acceptance criteria (EARS) / 受け入れ基準`,
    `1. WHEN the PR is opened THEN it SHALL add at least one new row with the next free id A<n> and a section with "What the visitor sees", "Why", "Notes", "Rough criteria" and "Risks".`,
    `2. Each new idea SHALL differ from every existing backlog title and every issue and PR title.`,
    `3. The PR SHALL change only \`.kiro/specs/backlog/alive-world.md\`.`,
    '',
    `## Spec reference / 仕様参照`,
    IDEATE_MARKER,
    '',
    `## Rules / ルール`,
    `- Spec change: needs owner approval. / 仕様変更: オーナーの承認が必要です。`,
    FIXED_NOTE,
    '',
    '_Created by the factory loop. / ファクトリーループが作成しました。_',
  ].join('\n');
  return { title, body, labels: [...LOOP_LABELS] };
}
