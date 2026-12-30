// Keeps the needs-comment label in sync with Kiro cloud sessions. Runs from the default branch only and reads
// data through the API; it never checks out or runs PR code.
// MODE=comment: one new comment (COMMENT_ID on ISSUE_NUMBER). MODE=scan: every open issue labelled kiro,
// flags sessions idle for KIRO_STALL_MINUTES (default 60). DRY_RUN=true only prints.
import { api, gh, repo } from './gh.mjs';
import { LABEL, onComment, detectStall, stallComment } from './kiro-status-lib.mjs';

const R = repo();
const DRY = process.env.DRY_RUN === 'true';
const MODE = process.env.MODE;

function ensureLabel() {
  try {
    api(`repos/${R}/labels/${encodeURIComponent(LABEL)}`);
  } catch {
    if (!DRY) gh(['api', `repos/${R}/labels`, '-f', `name=${LABEL}`, '-f', 'color=D93F0B', '-f', 'description=Kiro stopped, comment /kiro to continue / Kiroが停止、/kiro でコメントして再開']);
  }
}

function apply(n, { add, remove }, current) {
  for (const l of add.filter((l) => !current.includes(l))) {
    console.log(`#${n}: ${DRY ? 'would add' : 'add'} ${l}`);
    if (!DRY) gh(['api', `repos/${R}/issues/${n}/labels`, '-f', `labels[]=${l}`]);
  }
  for (const l of remove.filter((l) => current.includes(l))) {
    console.log(`#${n}: ${DRY ? 'would remove' : 'remove'} ${l}`);
    if (!DRY) gh(['api', '-X', 'DELETE', `repos/${R}/issues/${n}/labels/${encodeURIComponent(l)}`]);
  }
}

const labelsOf = (issue) => issue.labels.map((l) => l.name);

if (MODE === 'comment') {
  const n = Number(process.env.ISSUE_NUMBER);
  const c = api(`repos/${R}/issues/comments/${Number(process.env.COMMENT_ID)}`);
  const issue = api(`repos/${R}/issues/${n}`);
  if (!labelsOf(issue).includes('kiro')) {
    console.log(`#${n}: no kiro label, nothing to do`);
  } else {
    ensureLabel();
    apply(n, onComment({ body: c.body, author: c.user.login }), labelsOf(issue));
  }
} else if (MODE === 'scan') {
  const stallMinutes = Number(process.env.KIRO_STALL_MINUTES || 60);
  const issues = api(`repos/${R}/issues?state=open&labels=kiro&per_page=100`, { paginate: true });
  ensureLabel();
  for (const issue of issues) {
    const n = issue.number;
    const comments = api(`repos/${R}/issues/${n}/comments?per_page=100`, { paginate: true })
      .map((c) => ({ author: c.user.login, body: c.body, createdMs: Date.parse(c.created_at) }));
    const timeline = api(`repos/${R}/issues/${n}/timeline?per_page=100`, { paginate: true });
    const eventsMs = timeline.filter((e) => e.event !== 'commented' && e.created_at).map((e) => Date.parse(e.created_at));
    const openPrs = timeline
      .filter((e) => e.event === 'cross-referenced' && e.source?.issue?.pull_request && e.source.issue.state === 'open')
      .map((e) => Date.parse(e.source.issue.updated_at));
    const stall = detectStall(
      { labels: labelsOf(issue), comments, eventsMs, openPrUpdatedMs: openPrs.length ? Math.max(...openPrs) : null },
      Date.now(),
      stallMinutes,
    );
    if (!stall) continue;
    console.log(`#${n}: stalled for ${stall.idleMinutes} min`);
    apply(n, { add: [LABEL], remove: ['in progress'] }, labelsOf(issue));
    if (!DRY) gh(['api', `repos/${R}/issues/${n}/comments`, '-F', 'body=@-'], stallComment(stall));
  }
  console.log(`${issues.length} open kiro issues scanned`);
} else {
  throw new Error('MODE must be comment or scan');
}
