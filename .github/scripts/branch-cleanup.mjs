// Deletes stale factory/* and exp/* branches. Runs from the default branch, reads data through the API and never
// checks out PR code. MODE=close deletes the head branch of the closed PR (PR_NUMBER); MODE=sweep deletes branches
// with no open PR and no commit for MIN_AGE_DAYS. DRY_RUN=true only prints.
import { api, repo } from './gh.mjs';
import { shouldDeleteOnClose, staleBranches } from './branch-cleanup-lib.mjs';

const R = repo();
const DRY = process.env.DRY_RUN === 'true';
const MODE = process.env.MODE;

function remove(name) {
  console.log(`${DRY ? 'would delete' : 'delete'} ${name}`);
  if (DRY) return;
  try {
    api(`repos/${R}/git/refs/heads/${name.split('/').map(encodeURIComponent).join('/')}`, { method: 'DELETE' });
  } catch (e) {
    // 422 / 404: already deleted (for example by "Automatically delete head branches"). Not an error.
    console.log(`skip ${name}: ${String(e.message).split('\n')[0]}`);
  }
}

if (MODE === 'close') {
  const pr = api(`repos/${R}/pulls/${Number(process.env.PR_NUMBER)}`);
  if (pr.state !== 'closed') {
    console.log(`PR #${pr.number} is not closed; nothing to do`);
  } else if (shouldDeleteOnClose(pr, R)) {
    remove(pr.head.ref);
  } else {
    console.log(`keep ${pr.head.ref}`);
  }
} else if (MODE === 'sweep') {
  const minAgeDays = Number(process.env.MIN_AGE_DAYS || 7);
  const open = new Set(api(`repos/${R}/pulls?state=open&per_page=100`, { paginate: true }).map((p) => p.head.ref));
  const list = api(`repos/${R}/branches?per_page=100`, { paginate: true });
  const branches = list.map((br) => {
    const c = api(`repos/${R}/commits/${br.commit.sha}`);
    return { name: br.name, protected: br.protected, lastCommitMs: Date.parse(c.commit.committer.date) };
  });
  const stale = staleBranches(branches, open, Date.now(), minAgeDays);
  console.log(`${list.length} branches, ${stale.length} stale`);
  stale.forEach(remove);
} else {
  throw new Error('MODE must be close or sweep');
}
