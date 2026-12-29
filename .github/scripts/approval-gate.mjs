// Safety net for the approval policy. Runs from the default branch only and reads the issue through the API;
// it never checks out or runs PR code. ISSUE_NUMBER: the issue. DRY_RUN=true only prints.
import { api, gh, repo } from './gh.mjs';
import { NEEDS_LABEL, APPROVAL_MARKER, decideApproval, approvalComment } from './approval-lib.mjs';

const R = repo();
const DRY = process.env.DRY_RUN === 'true';
const n = Number(process.env.ISSUE_NUMBER);
if (!Number.isInteger(n) || n <= 0) throw new Error('ISSUE_NUMBER must be a positive integer');

function ensureLabel() {
  try {
    api(`repos/${R}/labels/${encodeURIComponent(NEEDS_LABEL)}`);
  } catch {
    if (!DRY) gh(['api', `repos/${R}/labels`, '-f', `name=${NEEDS_LABEL}`, '-f', 'color=FBCA04', '-f', 'description=Matches an approval condition, owner must approve / 承認条件に該当、オーナーの承認待ち']);
  }
}

const issue = api(`repos/${R}/issues/${n}`);
const labels = issue.labels.map((l) => l.name);
if (issue.pull_request) {
  console.log(`#${n}: pull request, skipped`);
} else if (!labels.includes('kiro') && !labels.includes('factory')) {
  console.log(`#${n}: no kiro or factory label, skipped`);
} else {
  const comments = api(`repos/${R}/issues/${n}/comments?per_page=100`, { paginate: true });
  const hasMarker = comments.some((c) => String(c.body ?? '').includes(APPROVAL_MARKER));
  const { action, categories } = decideApproval({ labels, title: issue.title, body: issue.body, hasMarker });
  console.log(`#${n}: ${action}${categories.length ? ` (${categories.join(', ')})` : ''}`);
  if (action === 'require') {
    if (!labels.includes(NEEDS_LABEL)) {
      console.log(`#${n}: ${DRY ? 'would add' : 'add'} ${NEEDS_LABEL}`);
      if (!DRY) {
        ensureLabel();
        gh(['api', `repos/${R}/issues/${n}/labels`, '-f', `labels[]=${NEEDS_LABEL}`]);
      }
    }
    if (!hasMarker) {
      console.log(`#${n}: ${DRY ? 'would post' : 'post'} approval comment`);
      if (!DRY) gh(['api', `repos/${R}/issues/${n}/comments`, '-F', 'body=@-'], approvalComment(categories));
    }
  } else if (action === 'clear') {
    console.log(`#${n}: ${DRY ? 'would remove' : 'remove'} ${NEEDS_LABEL}`);
    if (!DRY) gh(['api', '-X', 'DELETE', `repos/${R}/issues/${n}/labels/${encodeURIComponent(NEEDS_LABEL)}`]);
  }
}
