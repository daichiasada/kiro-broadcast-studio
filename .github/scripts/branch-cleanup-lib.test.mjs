import test from 'node:test';
import assert from 'node:assert/strict';
import { isCleanable, staleBranches, shouldDeleteOnClose, orphanAmplifyBranches, inUseAmplifyBranches, routedDeploymentIds, describeDeployment, findRoutedDeployments } from './branch-cleanup-lib.mjs';

const DAY = 24 * 60 * 60 * 1000;
const now = Date.parse('2026-01-20T00:00:00Z');
const b = (name, days, over = {}) => ({ name, protected: false, lastCommitMs: now - days * DAY, ...over });

test('isCleanable: only factory/* and exp/*, never main', () => {
  assert.equal(isCleanable('factory/7-x'), true);
  assert.equal(isCleanable('exp/migrations-root'), true);
  assert.equal(isCleanable('main'), false);
  assert.equal(isCleanable('feature/x'), false);
  assert.equal(isCleanable('factoryx/1'), false);
});

test('staleBranches: skips young, protected, open-PR and unrelated branches', () => {
  const list = [b('factory/1', 10), b('factory/2', 3), b('factory/3', 10, { protected: true }), b('factory/4', 10), b('main', 99), b('feature/y', 99)];
  assert.deepEqual(staleBranches(list, new Set(['factory/4']), now), ['factory/1']);
});

test('staleBranches: age boundary is inclusive', () => {
  assert.deepEqual(staleBranches([b('factory/1', 7)], new Set(), now), ['factory/1']);
  assert.deepEqual(staleBranches([b('factory/1', 6)], new Set(), now), []);
});

test('shouldDeleteOnClose: same-repo factory branch yes, fork or other name no', () => {
  const pr = (ref, full) => ({ head: { ref, repo: full ? { full_name: full } : null } });
  assert.equal(shouldDeleteOnClose(pr('factory/1', 'o/r'), 'o/r'), true);
  assert.equal(shouldDeleteOnClose(pr('factory/1', 'fork/r'), 'o/r'), false);
  assert.equal(shouldDeleteOnClose(pr('factory/1', null), 'o/r'), false);
  assert.equal(shouldDeleteOnClose(pr('main', 'o/r'), 'o/r'), false);
});

test('orphanAmplifyBranches: only branches whose Git branch is gone; keeps uploads and production', () => {
  const list = [
    { BranchName: 'factory-1-x', GitBranchName: 'factory/1-x' },
    { BranchName: 'factory-2-y', GitBranchName: 'factory/2-y' },
    { BranchName: 'source-upload' },
    { BranchName: 'production', GitBranchName: 'gone/branch' },
    { BranchName: 'manual' },
  ];
  assert.deepEqual(orphanAmplifyBranches(list, new Set(['main', 'factory/2-y'])), ['factory-1-x']);
  assert.deepEqual(orphanAmplifyBranches([], new Set()), []);
});

test('inUseAmplifyBranches: routed deployments and unfinished ones protect their branch', () => {
  const deps = [
    { DeploymentId: 'a', BranchName: 'factory-live', Status: 'SUCCEEDED' },
    { DeploymentId: 'b', BranchName: 'factory-old', Status: 'SUCCEEDED' },
    { DeploymentId: 'c', BranchName: 'factory-building', Status: 'IN_PROGRESS' },
    { DeploymentId: 'd', BranchName: 'factory-broken', Status: 'FAILED' },
  ];
  assert.deepEqual([...inUseAmplifyBranches(deps, new Set(['a']))].sort(), ['factory-building', 'factory-live']);
});

test('routedDeploymentIds: tolerates key and value casing', () => {
  const r = routedDeploymentIds({ aliases: [{ type: 'Environment', routingConfig: [{ deploymentId: 'a' }, { deploymentId: 'b' }] }, { Type: 'BRANCH', RoutingConfig: [{ DeploymentId: 'x' }] }] });
  assert.equal(r.aliases, 1);
  assert.deepEqual([...r.ids].sort(), ['a', 'b']);
  assert.equal(routedDeploymentIds({}).aliases, 0);
  assert.equal(routedDeploymentIds({ Aliases: 'oops' }).aliases, 0);
});

test('describeDeployment: only key names and a safe Type value', () => {
  const d = describeDeployment({ Aliases: [{ Type: 'https://x?token=secret', Url: 'u' }, { Type: 'ENVIRONMENT' }], Secret: 's' });
  assert.deepEqual(d.keys, ['Aliases', 'Secret']);
  assert.deepEqual(d.aliases, [{ keys: ['Type', 'Url'], type: 'string' }, { keys: ['Type'], type: 'ENVIRONMENT' }]);
  assert.ok(!JSON.stringify(d).includes('secret'));
});

test('findRoutedDeployments: searches back past deployments without routing', () => {
  const deps = [{ DeploymentId: 'n1', Status: 'SUCCEEDED' }, { DeploymentId: 'p', Status: 'IN_PROGRESS' }, { DeploymentId: 'n2', Status: 'SUCCEEDED' }, { DeploymentId: 'n3', Status: 'SUCCEEDED' }];
  const details = { n1: { Aliases: [] }, n2: { Aliases: [{ Type: 'ENVIRONMENT', RoutingConfig: [{ DeploymentId: 'n2' }] }] }, n3: {} };
  const calls = [];
  const r = findRoutedDeployments(deps, (id) => (calls.push(id), details[id]));
  assert.equal(r.from, 'n2');
  assert.deepEqual([...r.ids], ['n2']);
  assert.deepEqual(calls, ['n1', 'n2']);
  assert.equal(r.tried.length, 2);
});

test('findRoutedDeployments: null when nothing routes, and honours the limit', () => {
  const deps = Array.from({ length: 5 }, (_, i) => ({ DeploymentId: `d${i}`, Status: 'SUCCEEDED' }));
  const calls = [];
  const r = findRoutedDeployments(deps, (id) => (calls.push(id), {}), 3);
  assert.equal(r.ids, null);
  assert.equal(calls.length, 3);
});
