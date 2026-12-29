// Posts a bilingual report on the linked Issue when a PR is merged. Runs from the default branch only and reads
// data through the API; it never checks out or runs PR code.
// MODE=event: PR_NUMBER from pull_request_target closed. MODE=scan: merged PRs updated in the last
// REPORT_LOOKBACK_HOURS (default 48), because merges by automerge use github.token and fire no events.
// DRY_RUN=true only prints.
import { api, gh, repo } from './gh.mjs';
import { reportMarker, linkedIssues, buildReport } from './feature-report-lib.mjs';

const R = repo();
const DRY = process.env.DRY_RUN === 'true';
const MODE = process.env.MODE;
const SKIP_LABELS = ['factory-loop-status', 'daily-report'];

function report(pr) {
  if (!pr.merged_at) return;
  for (const { number: n, kind } of linkedIssues({ body: pr.body, headRef: pr.head?.ref })) {
    let issue;
    try { issue = api(`repos/${R}/issues/${n}`); } catch { console.log(`PR #${pr.number}: issue #${n} not found`); continue; }
    if (issue.pull_request || issue.labels.some((l) => SKIP_LABELS.includes(l.name))) continue;
    const comments = api(`repos/${R}/issues/${n}/comments?per_page=100`, { paginate: true });
    if (comments.some((c) => (c.body ?? '').includes(reportMarker(pr.number)))) {
      console.log(`PR #${pr.number}: #${n} already reported`);
      continue;
    }
    console.log(`PR #${pr.number}: ${DRY ? 'would report' : 'report'} on #${n} (${kind})`);
    if (!DRY) gh(['api', `repos/${R}/issues/${n}/comments`, '-F', 'body=@-'], buildReport({ pr, kind }));
  }
}

if (MODE === 'event') {
  report(api(`repos/${R}/pulls/${Number(process.env.PR_NUMBER)}`));
} else if (MODE === 'scan') {
  const hours = Number(process.env.REPORT_LOOKBACK_HOURS || 48);
  const sinceMs = Date.now() - (Number.isFinite(hours) && hours > 0 ? hours : 48) * 3600_000;
  let scanned = 0;
  for (let page = 1; page <= 5; page++) {
    const prs = api(`repos/${R}/pulls?state=closed&sort=updated&direction=desc&per_page=50&page=${page}`);
    for (const p of prs.filter((p) => Date.parse(p.updated_at) >= sinceMs && p.merged_at)) {
      scanned++;
      report(api(`repos/${R}/pulls/${p.number}`));
    }
    if (prs.length < 50 || Date.parse(prs[prs.length - 1].updated_at) < sinceMs) break;
  }
  console.log(`${scanned} merged PRs scanned`);
} else {
  throw new Error('MODE must be event or scan');
}
