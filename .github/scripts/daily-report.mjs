// Creates or updates ONE issue per JST day: "日次報告 / Daily report YYYY-MM-DD".
// Env: REPORT_DATE (optional, YYYY-MM-DD). Default: the JST day that just ended.
import { api, gh, repo, searchIssues } from './gh.mjs';
import { jstDate, jstDayStartMs, searchTime } from './automerge-lib.mjs';
import { formatReport, reportTitle, REPORT_LABEL } from './daily-report-lib.mjs';
import { STALLED_LABEL, NOTIFY_MARKER, LEGACY_MARKERS, notifiedIdleMinutes } from './stall-watch-lib.mjs';

const R = repo();
const input = (process.env.REPORT_DATE ?? '').trim();
if (input && !/^\d{4}-\d{2}-\d{2}$/.test(input)) throw new Error(`REPORT_DATE must be YYYY-MM-DD, got: ${input}`);
const day = input || jstDate(new Date(Date.now() - 3600_000));
const startMs = jstDayStartMs(day);
const endMs = startMs + 24 * 3600_000;

gh(['label', 'create', REPORT_LABEL, '--repo', R, '--color', 'fbca04', '--description', 'Daily post-report summary / 日次報告', '--force']);

const items = searchIssues(`repo:${R} is:pr is:merged merged:${searchTime(startMs)}..${searchTime(endMs - 1000)}`)
  .filter((i) => {
    const t = Date.parse(i.pull_request?.merged_at ?? '');
    return t >= startMs && t < endMs;
  });

const prs = items.map((i) => {
  const pr = api(`repos/${R}/pulls/${i.number}`);
  const checks = api(`repos/${R}/commits/${pr.head.sha}/check-runs?filter=latest&per_page=100`).check_runs;
  const statuses = api(`repos/${R}/commits/${pr.head.sha}/statuses?per_page=100`);
  return {
    number: i.number,
    title: i.title,
    labels: i.labels.map((l) => l.name),
    mergedByBot: pr.merged_by?.type === 'Bot',
    check: checks.find((c) => c.name === 'check')?.conclusion ?? 'unknown',
    e2e: statuses.find((s) => s.context === 'e2e-preview')?.state ?? 'unknown',
  };
});

const title = reportTitle(day);
// Open issues that stall-watch notified the owner about and that have not recovered.
const stalled = api(`repos/${R}/issues?labels=${encodeURIComponent(STALLED_LABEL)}&state=open&per_page=100`, { paginate: true })
  .filter((i) => !i.pull_request)
  .flatMap((i) => {
    const c = api(`repos/${R}/issues/${i.number}/comments?per_page=100`, { paginate: true })
      .filter((c) => (c.body ?? '').includes(NOTIFY_MARKER) || (c.body ?? '').includes(LEGACY_MARKERS[1])).pop();
    if (!c) return [];
    const sinceMin = Math.floor((Date.now() - Date.parse(c.created_at)) / 60000);
    return [{ number: i.number, title: i.title, idleMinutes: (notifiedIdleMinutes(c.body) ?? 0) + sinceMin }];
  });

const body = formatReport(day, prs, R, stalled);
const existing = api(`repos/${R}/issues?labels=${REPORT_LABEL}&state=all&per_page=100`, { paginate: true })
  .find((i) => !i.pull_request && i.title === title);
if (existing) {
  api(`repos/${R}/issues/${existing.number}`, { method: 'PATCH', fields: { body } });
  console.log(`Updated #${existing.number}: ${title}`);
} else {
  const created = api(`repos/${R}/issues`, { method: 'POST', fields: { title, body, 'labels[]': REPORT_LABEL } });
  console.log(`Created #${created.number}: ${title}`);
}
