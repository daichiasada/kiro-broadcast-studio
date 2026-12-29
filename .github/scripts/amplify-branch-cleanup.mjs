// Deletes Amplify Gen 3 preview branches (backend branch + its data) whose Git branch no longer exists.
// Amplify does not remove them when the Git branch is deleted, and the app has a 10-branch quota.
// Runs from main only (the IAM role trusts refs/heads/main). Never touches production. DRY_RUN=true only prints.
import { execFileSync } from 'node:child_process';
import { api, repo } from './gh.mjs';
import { orphanAmplifyBranches } from './branch-cleanup-lib.mjs';

const APP = process.env.AMPLIFY_APP;
const REGION = process.env.AMPLIFY_REGION;
const ENV = 'preview';
const DRY = process.env.DRY_RUN === 'true';

const aws = (args) => execFileSync('aws', ['amplifygen3', ...args, '--app', APP, '--env', ENV, '--region', REGION], { encoding: 'utf8' });

const amplify = JSON.parse(aws(['branch', 'list', '--output', 'json'])).branches ?? [];
const git = new Set(api(`repos/${repo()}/branches?per_page=100`, { paginate: true }).map((b) => b.name));
const orphans = orphanAmplifyBranches(amplify, git);
console.log(`${amplify.length} Amplify ${ENV} branches, ${orphans.length} without a Git branch`);

let failed = 0;
for (const name of orphans) {
  console.log(`${DRY ? 'would delete' : 'delete'} ${name}`);
  if (DRY) continue;
  try {
    // No --allow-deployed-branch: the branch of the active preview deployment is refused and kept.
    process.stdout.write(aws(['branch', 'delete', '--name', name, '--yes']));
  } catch (e) {
    const msg = `${e.stdout ?? ''}${e.stderr ?? ''}`;
    if (/active deployment|Nothing was deleted/i.test(msg)) {
      console.log(`keep ${name}: active preview deployment runs against it`);
    } else {
      failed += 1;
      console.log(`failed ${name}: ${msg.split('\n')[0]}`);
    }
  }
}
if (failed) process.exit(1);
