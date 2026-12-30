// Deletes Amplify Gen 3 preview branches (backend branch + its data) whose Git branch no longer exists.
// Amplify does not remove them when the Git branch is deleted, and the app has a 10-branch quota.
// Runs from main only (the IAM role trusts refs/heads/main). Never touches production. DRY_RUN=true only prints.
// Fail closed: the branch of the deployment the preview URL serves (and of unfinished deployments) is found here
// first; if that lookup fails, nothing is deleted. The CLI's own check only warns when it cannot run.
import { execFileSync } from 'node:child_process';
import { api, repo } from './gh.mjs';
import { orphanAmplifyBranches, inUseAmplifyBranches, findRoutedDeployments } from './branch-cleanup-lib.mjs';

const APP = process.env.AMPLIFY_APP;
const REGION = process.env.AMPLIFY_REGION;
const ENV = 'preview';
const DRY = process.env.DRY_RUN === 'true';

const aws = (args) =>
  execFileSync('aws', ['amplifygen3', ...args, '--app', APP, '--env', ENV, '--region', REGION], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const awsJson = (args) => JSON.parse(aws([...args, '--output', 'json']));

const deployments = awsJson(['deployment', 'list']).deployments ?? [];
// The environment alias lists the deployments it routes to; search succeeded deployments newest-first for one.
const seen = [...new Set(deployments.map((d) => d.Status))];
const found = findRoutedDeployments(deployments, (id) => awsJson(['deployment', 'get', '--id', id]));
if (!found.ids) {
  console.log(`deployment statuses seen: ${seen.join(', ') || 'none'}`);
  console.log(`structure of ${found.tried.length} deployment(s) checked (key names and alias Type only): ${JSON.stringify(found.tried)}`);
  throw new Error(`no routed environment alias in ${found.tried.length} succeeded deployment(s); refusing to delete`);
}
console.log(`routing read from deployment ${found.from}`);
const routed = found.ids;
const inUse = inUseAmplifyBranches(deployments, routed);
console.log(`in use: ${[...inUse].join(', ') || 'none'}`);

const amplify = awsJson(['branch', 'list']).branches ?? [];
const git = new Set(api(`repos/${repo()}/branches?per_page=100`, { paginate: true }).map((b) => b.name));
const orphans = orphanAmplifyBranches(amplify, git);
console.log(`${amplify.length} Amplify ${ENV} branches, ${orphans.length} without a Git branch`);

let failed = 0;
for (const name of orphans) {
  if (inUse.has(name)) {
    console.log(`keep ${name}: a deployment uses it`);
    continue;
  }
  console.log(`${DRY ? 'would delete' : 'delete'} ${name}`);
  if (DRY) continue;
  try {
    process.stdout.write(aws(['branch', 'delete', '--name', name, '--yes']));
  } catch (e) {
    failed += 1;
    console.log(`failed ${name}: ${`${e.stdout ?? ''}${e.stderr ?? ''}`.split('\n')[0]}`);
  }
}
if (failed) process.exit(1);
