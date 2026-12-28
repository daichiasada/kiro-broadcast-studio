// Post-report mode runner (issue #34). Runs from the default branch only: it reads PR data through the
// API and never checks out or executes PR head code.
import { api, gh, repo, searchIssues } from './gh.mjs';
import { decide, dailyLimit, jstDate, jstDayStartMs, searchTime } from './automerge-lib.mjs';

const MARKER = '<!-- automerge-status -->';
const LABELS = [
  ['post-report', '0e8a16', 'Merged without the owner, reported afterwards / オーナー確認なしでマージ済み(事後報告)'],
  ['confirmed', '1d76db', 'Owner has checked this post-report PR / オーナー確認済み'],
  ['pause-automerge', 'b60205', 'Stops auto-merge for this PR / このPRの自動マージを止める'],
];
const R = repo();
const DRY = process.env.DRY_RUN === 'true';

function ensureLabels() {
  for (const [name, color, description] of LABELS) {
    gh(['label', 'create', name, '--repo', R, '--color', color, '--description', description, '--force']);
  }
}

function mergedTodayCount() {
  // Only the current JST day, all pages. The client-side filter guards against search index looseness.
  const startMs = jstDayStartMs(jstDate(new Date()));
  const items = searchIssues(`repo:${R} is:pr is:merged label:post-report merged:>=${searchTime(startMs)}`);
  return items.filter((i) => Date.parse(i.pull_request?.merged_at ?? '') >= startMs).length;
}

// Runs on main from push (owner merges) or workflow_dispatch (dispatched below after each auto-merge, because
// merges made with GITHUB_TOKEN do not start push runs).
function recentCiConclusions() {
  const res = api(`repos/${R}/actions/workflows/ci.yml/runs?branch=main&status=completed&per_page=10`);
  return res.workflow_runs
    .filter((r) => ['push', 'workflow_dispatch'].includes(r.event) && r.conclusion !== 'cancelled' && r.conclusion !== 'skipped')
    .slice(0, 2)
    .map((r) => r.conclusion);
}

function e2eOk(sha) {
  const statuses = api(`repos/${R}/commits/${sha}/statuses?per_page=100`);
  const latest = statuses.find((s) => s.context === 'e2e-preview'); // newest first
  return latest?.state === 'success';
}

// A PR that closes an issue labelled factory-loop is held for the owner. Fails closed: a failed lookup holds the PR.
function isLoopHeld(pr) {
  try {
    if (pr.labels.some((l) => l.name === 'factory-loop')) return true;
    const numbers = [...String(pr.body ?? '').matchAll(/\b(?:closes|fixes|resolves)\s+#(\d+)/gi)].map((m) => m[1]);
    for (const n of new Set(numbers)) {
      const issue = api(`repos/${R}/issues/${n}`);
      if ((issue.labels ?? []).some((l) => (typeof l === 'string' ? l : l.name) === 'factory-loop')) return true;
    }
    return false;
  } catch (err) {
    console.error(`loop-held lookup failed, holding the PR: ${String(err.message).split('\n')[0]}`);
    return true;
  }
}

function dispatchCi() {
  try {
    gh(['workflow', 'run', 'ci.yml', '--repo', R, '--ref', 'main']);
  } catch (err) {
    console.error(`could not dispatch ci on main: ${String(err.message).split('\n')[0]}`);
  }
}

function upsertComment(number, text) {
  const body = `${MARKER}\n${text}`;
  const comments = api(`repos/${R}/issues/${number}/comments`, { paginate: true });
  const mine = comments.find((c) => c.body?.startsWith(MARKER));
  if (mine) {
    if (mine.body !== body) api(`repos/${R}/issues/comments/${mine.id}`, { method: 'PATCH', fields: { body } });
  } else {
    api(`repos/${R}/issues/${number}/comments`, { method: 'POST', fields: { body } });
  }
}

function safely(fn) {
  try {
    fn();
  } catch (err) {
    console.error(`non-fatal: ${String(err.message).split('\n')[0]}`);
  }
}

function main() {
  if (!DRY) ensureLabels();
  const limit = dailyLimit(process.env);
  const recentCiRuns = recentCiConclusions();
  let mergedToday = mergedTodayCount();
  const base = api(`repos/${R}`).default_branch;
  const prs = api(`repos/${R}/pulls?state=open&base=${encodeURIComponent(base)}&per_page=100`, { paginate: true });

  for (const item of prs) {
    if (item.draft) continue;
    const pr = api(`repos/${R}/pulls/${item.number}`);
    const sha = pr.head.sha;
    const files = api(`repos/${R}/pulls/${pr.number}/files?per_page=100`, { paginate: true })
      .flatMap((f) => [f.filename, f.previous_filename].filter(Boolean));
    const checkRuns = api(`repos/${R}/commits/${sha}/check-runs?filter=latest&per_page=100`).check_runs
      .map((c) => ({ name: c.name, conclusion: c.conclusion }));
    const verdict = decide({
      pr: { number: pr.number, draft: pr.draft, body: pr.body, fromFork: pr.head.repo?.full_name !== R },
      files,
      labels: pr.labels.map((l) => l.name),
      checkRuns,
      e2eOk: e2eOk(sha),
      mergedToday,
      recentCiRuns,
      limit,
      loopHeld: isLoopHeld(pr),
    });
    console.log(`#${pr.number} ${verdict.merge ? 'MERGE' : 'skip'}: ${verdict.reason}`);

    if (DRY) continue;
    if (!verdict.merge) {
      safely(() => upsertComment(pr.number, `**自動マージしません / Not auto-merged**\n\n${verdict.reason}\n\nオーナーがレビューします。 / The owner will review.`));
      continue;
    }
    let merged = false;
    try {
      // Add the label first so a merged PR is always reported, then merge only if the head is unchanged.
      gh(['pr', 'edit', String(pr.number), '--repo', R, '--add-label', 'post-report']);
      gh(['pr', 'merge', String(pr.number), '--repo', R, '--squash', '--match-head-commit', sha]);
      merged = true;
    } catch (err) {
      console.error(`#${pr.number} merge failed: ${String(err.message).split('\n')[0]}`);
      // Cleanup must not abort the loop, and must not run if the PR did get merged.
      safely(() => gh(['pr', 'edit', String(pr.number), '--repo', R, '--remove-label', 'post-report']));
      safely(() => upsertComment(pr.number, `**自動マージに失敗しました / Auto-merge failed**\n\nThe merge call was rejected (for example branch protection or a new commit). The owner will review. / マージが拒否されました。オーナーが確認します。`));
    }
    if (!merged) continue;

    // Post-merge steps: a failure here never undoes the merge or the label.
    mergedToday += 1;
    dispatchCi();
    safely(() => upsertComment(pr.number, `**自動マージしました (事後報告) / Auto-merged (post-report)**\n\nCI check: success / e2e-preview: success\n\n確認したらラベル \`confirmed\` を付けてください。戻すには \`git revert\` のPRを作ります。\nAdd the label \`confirmed\` once you have checked it. To undo, open a \`git revert\` PR.`));
    // The brake reads ci results once per run. Stop after one merge: the dispatched ci run ends with a
    // workflow_run event that starts the next pass with a fresh result.
    console.log('merged one PR; stopping so the next run sees the new ci result');
    break;
  }
}

main();
