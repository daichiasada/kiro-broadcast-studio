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
