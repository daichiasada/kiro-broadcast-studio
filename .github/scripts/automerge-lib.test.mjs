import test from 'node:test';
import assert from 'node:assert/strict';
import {
  linkedIssueNumbers, isLoopHeldPr,
  decide, touchesGate, gateLabels, missingSections, ciBrakeOn, dailyLimit,
  DEFAULT_DAILY_LIMIT, jstDate, jstDayStartMs,
} from './automerge-lib.mjs';

const body = `## Change / 変更内容
Fix a label.
## Commands run and results / 実行したコマンド
npm run check: exit 0
## Decisions taken with defaults / 既定値で決めたこと
none
## Not verified / 未検証
none
## Screenshots (#33) / スクリーンショット
N/A
## How to revert / 戻し方
git revert the PR
`;
const base = () => ({
  pr: { number: 1, draft: false, body },
  files: ['app/src/App.tsx'],
  labels: [],
  checkRuns: [{ name: 'check', conclusion: 'success' }],
  e2eOk: true,
  mergedToday: 0,
  recentCiRuns: ['success', 'success'],
  limit: 100,
});

test('default limit is 100 and env overrides it', () => {
  assert.equal(DEFAULT_DAILY_LIMIT, 100);
  assert.equal(dailyLimit({}), 100);
  assert.equal(dailyLimit({ AUTOMERGE_DAILY_LIMIT: '5' }), 5);
  assert.equal(dailyLimit({ AUTOMERGE_DAILY_LIMIT: 'x' }), 100);
  assert.equal(dailyLimit({ AUTOMERGE_DAILY_LIMIT: '0' }), 100);
});

test('touchesGate flags every gated path', () => {
  for (const f of [
    '.github/workflows/ci.yml', '.github/CODEOWNERS', '.kiro/agents/a.json', '.kiro/hooks/guard.json',
    '.kiro/settings/mcp.json', '.kiro/steering/factory.md', 'app/migrations/1.sql', 'AGENTS.md',
    '.gitleaks.toml', 'amplify.jsonc', 'app/amplify.jsonc', './AGENTS.md', '.github\\x.yml',
    'app/migrations/deep/nested/x.sql', 'app/../.github/x',
    'app/package.json', 'app/package-lock.json', 'app/.oxlintrc.json', 'app/tsconfig.json', 'app/tsconfig.app.json',
    'app/vite.config.ts', 'app/playwright.config.ts', 'app/scripts/aws.sh', '.githooks/pre-commit',
    'app/server/app.mjs', 'app/src/awsServices.ts',
  ]) assert.deepEqual(touchesGate([f]), [f.replace(/\\/g, '/').replace(/^\.\//, '')], f);
});

test('touchesGate ignores near-miss paths', () => {
  for (const f of [
    'app/migrationsX/1.sql', 'app/migrations', 'github/x.yml', '.githubx/a', '.kiro/specs/a.md',
    '.kiro/hooksX/a', 'docs/AGENTS.md', 'app/src/.github/x', 'README.md', 'app/src/amplify.jsonc',
    'AGENTS.md.bak', '.gitleaks.toml.bak', 'app/src/package.json', 'app/src/App.tsx', 'app/scriptsX/a.sh',
  ]) assert.deepEqual(touchesGate([f]), [], f);
});

test('gateLabels', () => {
  assert.deepEqual(gateLabels(['cost', 'x', 'Brand']), ['cost', 'Brand']);
  assert.deepEqual(gateLabels(['bug']), []);
});

test('missingSections', () => {
  assert.deepEqual(missingSections(body), []);
  assert.deepEqual(missingSections(''), ['change', 'commands', 'decisions', 'unverified', 'screenshots', 'revert']);
  assert.deepEqual(missingSections(body.replace('## How to revert / 戻し方\ngit revert the PR\n', '')), ['revert']);
  // empty section content counts as missing; HTML comments do not count as content
  assert.deepEqual(missingSections(body.replace('N/A', '<!-- todo -->')), ['screenshots']);
});

test('ciBrakeOn', () => {
  assert.equal(ciBrakeOn(['failure', 'failure']), true);
  assert.equal(ciBrakeOn(['failure', 'timed_out']), true);
  assert.equal(ciBrakeOn(['failure', 'success']), false);
  assert.equal(ciBrakeOn(['success', 'failure']), false);
  assert.equal(ciBrakeOn(['failure']), false);
  assert.equal(ciBrakeOn([]), false);
});

test('decide: merges when everything passes', () => {
  const d = decide(base());
  assert.equal(d.merge, true);
  assert.equal(d.code, 'ok');
});

test('decide: every refusal branch', () => {
  const cases = [
    ['draft', (a) => { a.pr.draft = true; }],
    ['fork', (a) => { a.pr.fromFork = true; }],
    ['paused', (a) => { a.labels = ['pause-automerge']; }],
    ['no-files', (a) => { a.files = []; }],
    ['gate-path', (a) => { a.files = ['app/src/a.ts', '.github/workflows/x.yml']; }],
    ['gate-label', (a) => { a.labels = ['production']; }],
    ['check', (a) => { a.checkRuns = [{ name: 'check', conclusion: 'failure' }]; }],
    ['check', (a) => { a.checkRuns = []; }],
    ['check', (a) => { a.checkRuns = [{ name: 'other', conclusion: 'success' }]; }],
    ['e2e', (a) => { a.e2eOk = false; }],
    ['body', (a) => { a.pr.body = 'no sections'; }],
    ['brake-ci', (a) => { a.recentCiRuns = ['failure', 'failure']; }],
    ['brake-limit', (a) => { a.mergedToday = 100; }],
  ];
  for (const [code, mutate] of cases) {
    const a = base();
    mutate(a);
    const d = decide(a);
    assert.equal(d.merge, false, code);
    assert.equal(d.code, code);
    assert.match(d.reason, / \/ /, 'reason is bilingual');
  }
});

test('decide: limit boundary', () => {
  const a = base();
  a.mergedToday = 99;
  assert.equal(decide(a).merge, true);
  a.mergedToday = 100;
  assert.equal(decide(a).merge, false);
  a.limit = 3;
  a.mergedToday = 3;
  assert.equal(decide(a).code, 'brake-limit');
});

test('decide: a gated file always wins, even with everything else green', () => {
  for (const f of ['.github/x', '.kiro/agents/x', '.kiro/hooks/x', '.kiro/settings/x', 'app/migrations/x']) {
    const a = base();
    a.files = ['app/src/a.ts', f];
    assert.equal(decide(a).merge, false, f);
  }
});

test('decide: missing input fails closed', () => {
  assert.equal(decide().merge, false);
  assert.equal(decide({}).merge, false);
});

test('JST helpers', () => {
  assert.equal(jstDate(new Date('2026-01-01T14:59:59Z')), '2026-01-01');
  assert.equal(jstDate(new Date('2026-01-01T15:00:00Z')), '2026-01-02');
  assert.equal(new Date(jstDayStartMs('2026-01-02')).toISOString(), '2026-01-01T15:00:00.000Z');
});

test('loopHeld holds a factory-loop PR even when every other condition passes', () => {
  const held = decide({ ...base(), loopHeld: true });
  assert.equal(held.merge, false);
  assert.equal(held.code, 'loop-held');
  assert.match(held.reason, /owner merges/);
  assert.match(held.reason, /オーナー/);
  assert.equal(decide({ ...base(), loopHeld: false }).merge, true);
  assert.equal(decide(base()).merge, true);
});

test('linkedIssueNumbers accepts every closing keyword form and the factory branch number', () => {
  const nums = (body, headRef) => linkedIssueNumbers({ body, headRef }).sort((a, b) => a - b);
  assert.deepEqual(nums('Closes #7'), [7]);
  assert.deepEqual(nums('closes: #7'), [7]);
  assert.deepEqual(nums('Fixes owner/repo#8'), [8]);
  assert.deepEqual(nums('Resolved #9 and fixed: #10, close #11, resolve #12, fix #13, closed #14, resolves #15'), [9, 10, 11, 12, 13, 14, 15]);
  assert.deepEqual(nums('see #99, closest to #98'), []);
  assert.deepEqual(nums('', 'factory/6-factory-loop'), [6]);
  assert.deepEqual(nums('Closes #6', 'factory/6-x'), [6]);
  assert.deepEqual(nums('', 'feature/6-x'), []);
  assert.deepEqual(linkedIssueNumbers(), []);
});

test('isLoopHeldPr holds by label, by linked loop issue, by factory branch, and when the lookup fails', () => {
  const lookup = (map) => (n) => { if (!(n in map)) throw new Error('404'); return map[n]; };
  const labels = lookup({ 7: ['factory-loop', 'kiro'], 8: ['factory'] });
  assert.equal(isLoopHeldPr({ labels: ['factory-loop'], body: '', headRef: 'x' }, labels), true);
  assert.equal(isLoopHeldPr({ labels: [], body: 'Closes: #7', headRef: 'x' }, labels), true);
  assert.equal(isLoopHeldPr({ labels: [], body: 'Fixes owner/repo#7', headRef: 'x' }, labels), true);
  assert.equal(isLoopHeldPr({ labels: [], body: 'no link', headRef: 'factory/7-slug' }, labels), true);
  assert.equal(isLoopHeldPr({ labels: [], body: 'Closes #8', headRef: 'factory/8-slug' }, labels), false);
  assert.equal(isLoopHeldPr({ labels: [], body: 'no link', headRef: 'factory/slug' }, labels), true);
  assert.equal(isLoopHeldPr({ labels: [], body: 'no link', headRef: 'feature/x' }, labels), false);
  assert.equal(isLoopHeldPr({ labels: [], body: 'Closes #404', headRef: 'x' }, labels), true);
});
