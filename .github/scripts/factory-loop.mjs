// Factory loop runner (issue #6, "Kiro is alive"). Runs from the default branch only. It reads issue and PR
// data through the API and never checks out or executes PR code. It creates at most ONE issue per run
// (label kiro starts a Kiro cloud session). It never pushes, merges or deploys.
import { appendFileSync, readFileSync } from 'node:fs';
import { api, gh, repo } from './gh.mjs';
import { jstDate, jstDayStartMs } from './automerge-lib.mjs';
import {
  parseBacklog, remainingIdeas, pickNextIdea, loopLimits, loopEnabled, decideLoop, buildIssue, buildIdeateIssue,
  ideateAllowed, addedNovelRow, LOOP_LABEL, LOOP_LABELS, IDEATE_MARKER,
} from './factory-loop-lib.mjs';

const BACKLOG_FILE = '.kiro/specs/backlog/alive-world.md';
const STATUS_LABEL = 'factory-loop-status';
const LABELS = [
  ['kiro', '5319e7', 'Starts a Kiro cloud session / Kiroクラウドセッションを開始'],
  ['factory', 'fbca04', 'Factory task / ファクトリータスク'],
  [LOOP_LABEL, 'c5def5', 'Created by the factory loop / ファクトリーループが作成'],
  ['in progress', 'fef2c0', 'Work in progress / 作業中'],
  [STATUS_LABEL, 'ededed', 'Factory loop status / ファクトリーループ状況'],
];
const R = repo();
const DRY = process.env.DRY_RUN === 'true';

function ensureLabels() {
  for (const [name, color, description] of LABELS) {
    gh(['label', 'create', name, '--repo', R, '--color', color, '--description', description, '--force']);
  }
}

const hasLabel = (item, name) => (item.labels ?? []).some((l) => (typeof l === 'string' ? l : l.name) === name);

// Same logic as automerge.mjs: ci on main from push or workflow_dispatch.
function recentCiConclusions() {
  const res = api(`repos/${R}/actions/workflows/ci.yml/runs?branch=main&status=completed&per_page=10`);
  return res.workflow_runs
    .filter((r) => ['push', 'workflow_dispatch'].includes(r.event) && r.conclusion !== 'cancelled' && r.conclusion !== 'skipped')
    .slice(0, 2)
    .map((r) => r.conclusion);
}

// The two latest completed ci runs of factory/* PR branches (pull_request events), latest first.
function recentLoopPrCiConclusions() {
  const res = api(`repos/${R}/actions/workflows/ci.yml/runs?event=pull_request&status=completed&per_page=30`);
  return res.workflow_runs
    .filter((r) => String(r.head_branch ?? '').startsWith('factory/') && r.conclusion !== 'cancelled' && r.conclusion !== 'skipped')
    .slice(0, 2)
    .map((r) => r.conclusion);
}

function ideateHistory(issues, prs, backlogTitles) {
  const knownOther = [...issues, ...prs].map((i) => i.title ?? '');
  const ideate = issues
    .filter((i) => hasLabel(i, LOOP_LABEL) && String(i.body ?? '').includes(IDEATE_MARKER))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  return ideate.map((issue, idx) => {
    if (issue.state === 'open') return { state: 'open', fruitful: false };
    if (idx >= 2) return { state: 'closed', fruitful: false }; // only the latest two matter
    const closing = prs.find((p) => p.merged && new RegExp(`\\b(?:closes|fixes|resolves)\\s+#${issue.number}\\b`, 'i').test(p.body ?? ''));
    if (!closing) return { state: 'closed', fruitful: false };
    try {
      const files = api(`repos/${R}/pulls/${closing.number}/files?per_page=100`, { paginate: true });
      const f = files.find((x) => x.filename === BACKLOG_FILE);
      return { state: 'closed', fruitful: Boolean(f && addedNovelRow(f.patch, [...backlogTitles, ...knownOther])) };
    } catch (err) {
      console.error(`ideate history lookup failed (counted as fruitless): ${String(err.message).split('\n')[0]}`);
      return { state: 'closed', fruitful: false };
    }
  });
}

function upsertStatus(code, reason) {
  const day = jstDate(new Date());
  const title = `Factory loop status / ファクトリーループ状況 ${day}`;
  const found = api(`repos/${R}/issues?state=open&labels=${encodeURIComponent(STATUS_LABEL)}&per_page=100`, { paginate: true })
    .filter((i) => !i.pull_request && i.title === title);
  const marker = `<!-- factory-loop-status:${code} -->`;
  const text = `${marker}\n**${code}**: ${reason}`;
  if (found.length === 0) {
    gh(['issue', 'create', '--repo', R, '--title', title, '--label', STATUS_LABEL, '--body-file', '-'],
      `${text}\n\n_One comment per stop code per day. / 停止理由ごとに1日1コメント。_`);
    return;
  }
  const number = found[0].number;
  const comments = api(`repos/${R}/issues/${number}/comments`, { paginate: true });
  const mine = comments.find((c) => c.body?.startsWith(marker));
  if (mine) {
    if (mine.body !== text) api(`repos/${R}/issues/comments/${mine.id}`, { method: 'PATCH', fields: { body: text } });
  } else {
    api(`repos/${R}/issues/${number}/comments`, { method: 'POST', fields: { body: text } });
  }
}

function summary(lines) {
  console.log(lines);
  if (!process.env.GITHUB_STEP_SUMMARY) return;
  try {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines}\n`);
  } catch (err) {
    console.error(`could not write job summary: ${String(err.message).split('\n')[0]}`);
  }
}

function main() {
  const enabled = loopEnabled(process.env);
  const limits = loopLimits(process.env);
  if (!enabled) {
    const verdict = decideLoop({ enabled, limits });
    summary(`Factory loop: ${verdict.code}. ${verdict.reason}`);
    return;
  }
  if (!DRY) ensureLabels();

  const ideas = parseBacklog(readFileSync(BACKLOG_FILE, 'utf8'));
  // Issues and PRs (the issues API lists both). Used only for ids, titles, state and labels.
  const all = api(`repos/${R}/issues?state=all&per_page=100`, { paginate: true });
  const issues = all.filter((i) => !i.pull_request && !hasLabel(i, STATUS_LABEL));
  const prs = all.filter((i) => i.pull_request).map((i) => ({ ...i, merged: Boolean(i.pull_request.merged_at) }));

  const dayStart = jstDayStartMs(jstDate(new Date()));
  const startedToday = issues.filter((i) => hasLabel(i, LOOP_LABEL) && Date.parse(i.created_at) >= dayStart).length;
  const base = api(`repos/${R}`).default_branch;
  const openLoopPrs = api(`repos/${R}/pulls?state=open&base=${encodeURIComponent(base)}&per_page=100`, { paginate: true })
    .filter((p) => String(p.head?.ref ?? '').startsWith('factory/')).length;

  let idea = pickNextIdea({ ideas, issues, prs });
  let task = idea ? buildIssue(idea) : null;
  if (!idea && remainingIdeas({ ideas, issues, prs }).length === 0) {
    // Every backlog idea is used: allow one ideate task unless the well is dry.
    if (ideateAllowed({ ideateIssues: ideateHistory(issues, prs, ideas.map((i) => i.title)) })) {
      idea = { id: undefined };
      task = buildIdeateIssue();
    }
  }

  const verdict = decideLoop({
    enabled, startedToday, openLoopPrs, recentCiRuns: recentCiConclusions(), recentLoopPrCiRuns: recentLoopPrCiConclusions(), idea, limits,
  });
  summary(`Factory loop: ${verdict.code}. ${verdict.reason}`);

  if (!verdict.start) {
    if (!DRY) {
      try {
        upsertStatus(verdict.code, verdict.reason);
      } catch (err) {
        console.error(`non-fatal: could not post status: ${String(err.message).split('\n')[0]}`);
      }
    }
    return;
  }
  if (DRY) {
    console.log(`DRY_RUN: would create issue "${task.title}"`);
    return;
  }
  const args = ['issue', 'create', '--repo', R, '--title', task.title, '--body-file', '-'];
  for (const l of LOOP_LABELS) args.push('--label', l);
  console.log(gh(args, task.body).trim()); // exactly one issue per run
}

main();
