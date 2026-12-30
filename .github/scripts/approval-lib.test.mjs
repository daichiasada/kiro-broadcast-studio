import test from 'node:test';
import assert from 'node:assert/strict';
import { APPROVAL_CATEGORIES, APPROVAL_MARKER, matchApproval, decideApproval, approvalComment } from './approval-lib.mjs';

const positives = {
  'aws-resource': ['Create a new S3 bucket for captions', 'AWSリソースを追加する'],
  cost: ['This will incur billing on a paid API', '有料プランに切り替える'],
  deletion: ['Delete the old DynamoDB table', '古いテーブルを削除する'],
  'production-data': ['Backfill the production database', '本番データを更新する'],
  auth: ['Add login with Cognito', '認証と権限を変更する'],
};

for (const [id, [en, ja]] of Object.entries(positives)) {
  test(`${id}: matches an EN and a JA example`, () => {
    assert.ok(matchApproval(en).includes(id), en);
    assert.ok(matchApproval(ja).includes(id), ja);
  });
}

test('every category has a positive example here', () => {
  assert.deepEqual(APPROVAL_CATEGORIES.map((c) => c.id).sort(), Object.keys(positives).sort());
});

test('UI and prop issues match nothing', () => {
  for (const t of [
    'add street props (lamp posts, benches) to the town tile',
    'cloud tile props',
    'delete a git branch',
    'remove unused CSS',
    'Add awnings and doors to the facade. 看板の見た目を調整する',
  ]) {
    assert.deepEqual(matchApproval(t), [], t);
  }
});

test('fenced code and HTML comments are ignored; matching is case-insensitive', () => {
  assert.deepEqual(matchApproval('Fix the bench\n```\nDELETE FROM production data\n```'), []);
  assert.deepEqual(matchApproval('Fix the bench <!-- login with cognito -->'), []);
  assert.deepEqual(matchApproval('ADD LOGIN'), ['auth']);
});

test('decideApproval: none, require, clear', () => {
  assert.deepEqual(decideApproval({ labels: ['kiro'], title: 'Add benches', body: 'props' }), { action: 'none', categories: [] });
  assert.deepEqual(decideApproval({ labels: ['kiro'], title: 'Add login', body: '' }), { action: 'require', categories: ['auth'] });
  assert.equal(decideApproval({ labels: ['kiro', 'needs-approval'], title: 'Add login', body: '' }).action, 'require');
  assert.equal(decideApproval({ labels: ['kiro', 'needs-approval'], title: 'Add login', body: '', hasMarker: true }).action, 'none');
  assert.equal(decideApproval({ labels: ['kiro', 'approved', 'needs-approval'], title: 'Add login', body: '' }).action, 'clear');
  assert.equal(decideApproval({ labels: ['kiro', 'approved'], title: 'Add login', body: '' }).action, 'none');
});

test('approvalComment: marker, JA first, category labels, UI note', () => {
  const c = approvalComment(['aws-resource', 'auth']);
  assert.ok(c.startsWith(APPROVAL_MARKER));
  assert.ok(c.indexOf('承認が必要です') < c.indexOf('Owner approval required'));
  assert.ok(!c.includes('Deleting data'));
  assert.ok(c.includes('新しいAWSリソースの作成') && c.includes('Authentication or authorization changes'));
  assert.ok(c.includes('approved') && c.includes('Visual or UI changes'));
  assert.ok(!c.includes('\u2014'));
});

// Body as GitHub renders .github/ISSUE_TEMPLATE/factory-task.yml (labels only, one `- [ ]` line per option).
const rendered = (ticked = []) => {
  const box = (l) => `- [${ticked.includes(l) ? 'x' : ' '}] ${l}`;
  const approval = [
    'Creating new AWS resources / 新しいAWSリソースの作成',
    'Changes that incur cost or billing / 費用・課金が発生する変更',
    'Deleting data or resources / データやリソースの削除',
    'Changing production data / 本番データの変更',
    'Authentication or authorization changes / 認証・認可の変更',
  ];
  const gates = [
    'New or changed requirement (scope)',
    'Paid AWS API, new integration, IAM or account change',
    'Database migration',
    'Agents, hooks, settings or CI workflows',
    'Brand (logos, public images)',
  ];
  return [
    '### Intent / 目的', '', 'Make the bench sprite bigger', '',
    '### Acceptance criteria / 受け入れ基準', '', '- WHEN the page loads THEN the system SHALL show it (check: e2e)', '',
    '### Spec reference / 仕様参照', '', '_No response_', '',
    '### Needs owner approval before work / 着手前にオーナー承認が必要', '', ...approval.map(box), '',
    '### Gates this touches (the owner decides) / 触れるゲート(オーナーが判断)', '', ...gates.map(box),
  ].join('\n');
};

test('rendered template body with nothing ticked matches no category and needs no approval', () => {
  assert.deepEqual(matchApproval(rendered()), []);
  assert.deepEqual(decideApproval({ labels: ['kiro'], title: 'Bigger bench', body: rendered() }), { action: 'none', categories: [] });
});

test('ticked boxes in a rendered template body count, unticked ones do not', () => {
  const body = rendered(['Creating new AWS resources / 新しいAWSリソースの作成', 'Authentication or authorization changes / 認証・認可の変更']);
  assert.deepEqual(matchApproval(body), ['aws-resource', 'auth']);
  assert.equal(decideApproval({ labels: ['kiro'], title: 'Bigger bench', body }).action, 'require');
});

test('every approval option ticked individually yields its own category', () => {
  const opts = [
    ['Creating new AWS resources / 新しいAWSリソースの作成', 'aws-resource'],
    ['Changes that incur cost or billing / 費用・課金が発生する変更', 'cost'],
    ['Deleting data or resources / データやリソースの削除', 'deletion'],
    ['Changing production data / 本番データの変更', 'production-data'],
    ['Authentication or authorization changes / 認証・認可の変更', 'auth'],
  ];
  for (const [label, id] of opts) assert.ok(matchApproval(rendered([label])).includes(id), id);
});

test('issue text still matches next to an unticked template', () => {
  const body = rendered().replace('Make the bench sprite bigger', 'Add login with cognito');
  assert.deepEqual(matchApproval(body), ['auth']);
});

test('unticked checkbox lines are ignored in any list style; ticked ones are kept', () => {
  assert.deepEqual(matchApproval('* [ ] delete the production database\n1. [ ] add login'), []);
  assert.deepEqual(matchApproval('- [X] delete the production database'), ['deletion', 'production-data']);
});

test('lines stating that no approval condition applies are ignored', () => {
  const ja = '承認条件には該当しません(AWS リソースの新規作成、削除、認証の変更なし)';
  const en = 'No approval condition applies (no new AWS resource, deletion or auth change)';
  assert.deepEqual(matchApproval(ja), []);
  assert.deepEqual(matchApproval(en), []);
  assert.equal(decideApproval({ labels: ['kiro'], title: 'Tile props', body: `${ja}\n${en}` }).action, 'none');
});

test('the no-condition exemption covers only that line', () => {
  const body = 'No approval condition applies to the UI part.\nAlso create a new S3 bucket.';
  assert.deepEqual(matchApproval(body), ['aws-resource']);
});
