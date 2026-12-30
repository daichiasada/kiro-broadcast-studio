// Finds stalled open Issues, adds the `stalled` label and notifies the owner once per stall episode. It never posts
// /kiro: Kiro ignores /kiro comments written by bots, so resuming is up to the owner or the orchestrator agent.
// Runs from the default branch only and reads data through the API; it never checks out PR code.
// Env: STALL_WATCH_MINUTES, OWNER, DRY_RUN. Uses github.token only.
import { api, gh, repo } from './gh.mjs';
import { STALLED_LABEL, ACTIONS_BOT, stallConfig, decideStall, findSessionUrl, notifyComment } from './stall-watch-lib.mjs';

const R = repo();
const DRY = process.env.DRY_RUN === 'true';
const OWNER = process.env.OWNER || R.split('/')[0];
const { thresholdMin } = stallConfig(process.env);

function ensureLabel() {
  try {
    api(`repos/${R}/labels/${encodeURIComponent(STALLED_LABEL)}`);
  } catch {
    if (!DRY) gh(['api', `repos/${R}/labels`, '-f', `name=${STALLED_LABEL}`, '-f', 'color=B60205', '-f', 'description=Kiro stopped or went silent / Kiroが停止または無反応']);
  }
}

function post(n, body) {
  gh(['api', `repos/${R}/issues/${n}/comments`, '-F', 'body=@-'], body);
}

const firstLine = (e) => String(e?.stderr || e?.message || e).trim().split('\n')[0].slice(0, 200);

const byNumber = new Map();
for (const label of ['in progress', 'needs-comment', 'kiro']) {
  for (const i of api(`repos/${R}/issues?state=open&labels=${encodeURIComponent(label)}&per_page=100`, { paginate: true })) {
    if (!i.pull_request) byNumber.set(i.number, i);
  }
}
const issues = [...byNumber.values()];
ensureLabel();
const failures = [];

function scan(issue) {
  const n = issue.number;
  const labels = issue.labels.map((l) => l.name);
  const comments = api(`repos/${R}/issues/${n}/comments?per_page=100`, { paginate: true })
    .map((c) => ({ author: c.user.login, body: c.body, createdMs: Date.parse(c.created_at) }));
  const timeline = api(`repos/${R}/issues/${n}/timeline?per_page=100`, { paginate: true });
  const eventsMs = timeline
    .filter((e) => e.event !== 'commented' && e.created_at && (e.actor?.login ?? e.author?.name) !== ACTIONS_BOT)
    .map((e) => Date.parse(e.created_at));
  const openPrs = timeline
    .filter((e) => e.event === 'cross-referenced' && e.source?.issue?.pull_request && e.source.issue.state === 'open')
    .map((e) => Date.parse(e.source.issue.updated_at));
  const d = decideStall({
    labels, comments, eventsMs, openPrUpdatedMs: openPrs.length ? Math.max(...openPrs) : null,
    nowMs: Date.now(), thresholdMin,
  });
  if (d.action !== 'none') console.log(`#${n}: ${d.action} (idle ${d.idleMinutes} min)`);
  if (DRY || d.action === 'none') return;
  if (d.action === 'recover') {
    gh(['api', '-X', 'DELETE', `repos/${R}/issues/${n}/labels/${encodeURIComponent(STALLED_LABEL)}`]);
  } else if (d.action === 'notify') {
    if (!labels.includes(STALLED_LABEL)) gh(['api', `repos/${R}/issues/${n}/labels`, '-f', `labels[]=${STALLED_LABEL}`]);
    post(n, notifyComment(OWNER, d.idleMinutes, findSessionUrl(comments)));
  }
}

// One failing issue must not stop the scan.
for (const issue of issues) {
  try {
    scan(issue);
  } catch (e) {
    failures.push(issue.number);
    console.log(`#${issue.number}: ERROR ${firstLine(e)}`);
  }
}
console.log(`${issues.length} issues scanned (threshold ${thresholdMin} min), ${failures.length} failed`);
if (failures.length) {
  console.log(`Failed issues: ${failures.map((n) => `#${n}`).join(', ')}`);
  process.exit(1);
}
