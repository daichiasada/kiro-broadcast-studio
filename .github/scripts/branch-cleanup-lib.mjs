// Pure rules for deleting stale branches. No I/O here, so the rules are unit-tested.

/** Branches that are never deleted, whatever their age. */
export const KEEP = new Set(['main']);

/** A branch the cleanup may delete after its PR is closed (factory/* and exp/* only; other names are left to people). */
export function isCleanable(name) {
  return !KEEP.has(name) && /^(factory|exp)\//.test(name);
}

/**
 * Picks branches to delete in the scheduled sweep.
 * branches: [{ name, protected, lastCommitMs }], openPrBranches: Set of head branch names with an open PR.
 */
export function staleBranches(branches, openPrBranches, nowMs, minAgeDays = 7) {
  const minAgeMs = minAgeDays * 24 * 60 * 60 * 1000;
  return branches
    .filter((b) => !b.protected && isCleanable(b.name) && !openPrBranches.has(b.name) && nowMs - b.lastCommitMs >= minAgeMs)
    .map((b) => b.name);
}

/** On a closed PR: delete its head branch only if it lives in this repo (never a fork) and is cleanable. */
export function shouldDeleteOnClose(pr, repoFullName) {
  return pr.head.repo?.full_name === repoFullName && isCleanable(pr.head.ref);
}

/** Amplify Gen 3 preview branches that must never be deleted by the cleanup. */
export const AMPLIFY_KEEP = new Set(['production', 'source-upload']);

/**
 * Picks Amplify preview branches whose Git branch no longer exists on GitHub.
 * amplifyBranches: [{ BranchName, GitBranchName? }] from `aws amplifygen3 branch list --output json`.
 * gitBranches: Set of branch names that exist on GitHub. Branches without a Git branch (manual uploads) are kept.
 */
export function orphanAmplifyBranches(amplifyBranches, gitBranches) {
  return amplifyBranches
    .filter((b) => b.GitBranchName && !AMPLIFY_KEEP.has(b.BranchName) && !gitBranches.has(b.GitBranchName))
    .map((b) => b.BranchName);
}

/**
 * Amplify branches that must not be deleted because a deployment uses them: the deployments the environment
 * alias routes to (routedIds) and any deployment that has not finished yet.
 * deployments: [{ DeploymentId, BranchName, Status }] from `aws amplifygen3 deployment list --output json`.
 */
export function inUseAmplifyBranches(deployments, routedIds) {
  const done = new Set(['SUCCEEDED', 'FAILED', 'CANCELLED']);
  return new Set(
    deployments.filter((d) => d.BranchName && (routedIds.has(d.DeploymentId) || !done.has(d.Status))).map((d) => d.BranchName),
  );
}

const pick = (o, ...names) => {
  for (const n of names) if (o && o[n] !== undefined) return o[n];
  const lower = names.map((n) => n.toLowerCase());
  const k = Object.keys(o ?? {}).find((key) => lower.includes(key.toLowerCase()));
  return k === undefined ? undefined : o[k];
};

/**
 * Deployment ids an environment alias routes to, from a `deployment get` response.
 * Tolerates key casing (Aliases/aliases, Type/type, RoutingConfig/routingConfig, DeploymentId/deploymentId)
 * and the value 'ENVIRONMENT' in any case. Returns { aliases, ids }: aliases is the number of environment aliases found.
 */
export function routedDeploymentIds(detail) {
  const list = pick(detail, 'Aliases');
  const env = (Array.isArray(list) ? list : []).filter((a) => String(pick(a, 'Type') ?? '').toUpperCase() === 'ENVIRONMENT');
  const ids = new Set();
  for (const a of env) {
    const cfg = pick(a, 'RoutingConfig');
    for (const r of Array.isArray(cfg) ? cfg : []) {
      const id = pick(r, 'DeploymentId');
      if (id) ids.add(id);
    }
  }
  return { aliases: env.length, ids };
}

const safeValue = (v) => (typeof v === 'string' && /^[A-Za-z0-9_.:-]{1,40}$/.test(v) ? v : typeof v);

/** Structure-only summary of a `deployment get` response for logs: key names and Type values, never other values. */
export function describeDeployment(detail) {
  const list = pick(detail, 'Aliases');
  return {
    keys: Object.keys(detail ?? {}),
    aliases: Array.isArray(list)
      ? list.map((a) => ({ keys: Object.keys(a ?? {}), type: safeValue(pick(a, 'Type')) }))
      : typeof list,
  };
}

/**
 * Walks succeeded deployments newest-first (at most `limit`) until one has an environment alias that routes somewhere.
 * get(id) returns the `deployment get` response. Returns { ids, from, tried }; ids is null when none was found.
 * tried holds a structure-only summary per deployment looked at.
 */
export function findRoutedDeployments(deployments, get, limit = 20) {
  const tried = [];
  for (const d of deployments.filter((x) => x.Status === 'SUCCEEDED').slice(0, limit)) {
    const detail = get(d.DeploymentId);
    const { aliases, ids } = routedDeploymentIds(detail);
    tried.push({ id: d.DeploymentId, ...describeDeployment(detail) });
    if (aliases > 0 && ids.size > 0) return { ids, from: d.DeploymentId, tried };
  }
  return { ids: null, from: null, tried };
}
