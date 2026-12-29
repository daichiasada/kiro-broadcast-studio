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
