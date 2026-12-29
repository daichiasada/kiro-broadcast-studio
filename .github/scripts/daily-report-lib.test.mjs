import test from 'node:test';
import assert from 'node:assert/strict';
import { reconcile, formatReport, reportTitle } from './daily-report-lib.mjs';

const pr = (number, over = {}) => ({ number, title: `T${number}`, labels: ['post-report'], mergedByBot: true, check: 'success', e2e: 'success', ...over });

test('title is bilingual and dated', () => {
  assert.equal(reportTitle('2026-01-02'), '日次報告 / Daily report 2026-01-02');
});

test('reconcile: consistent day', () => {
  const r = reconcile([pr(1), pr(2)]);
  assert.deepEqual([r.mergedByAutomerge, r.labelled, r.ok], [2, 2, true]);
});

test('reconcile: flags merged by automerge without label and labelled by human', () => {
  const r = reconcile([pr(1, { labels: [] }), pr(2, { mergedByBot: false }), pr(3, { mergedByBot: false, labels: [] })]);
  assert.equal(r.ok, false);
  assert.deepEqual(r.botWithoutLabel.map((p) => p.number), [1]);
  assert.deepEqual(r.labelledByHuman.map((p) => p.number), [2]);
});

test('formatReport lists number, title, result and the counts', () => {
  const text = formatReport('2026-01-02', [pr(7, { title: 'a | b' }), pr(5, { labels: ['post-report', 'confirmed'] })], 'o/r');
  assert.match(text, /# 日次報告 \/ Daily report 2026-01-02/);
  assert.match(text, /\[#5\]\(https:\/\/github.com\/o\/r\/pull\/5\) \| T5 \| merged \| success \| success \| yes/);
  assert.match(text, /\| a \\\| b \|/);
  assert.ok(text.indexOf('#5]') < text.indexOf('#7]'));
  assert.match(text, /Merged by automerge: 2/);
  assert.match(text, /consistent/);
});

test('formatReport shows mismatch and empty day', () => {
  assert.match(formatReport('2026-01-02', [pr(1, { labels: [] })]), /MISMATCH[\s\S]*#1/);
  const empty = formatReport('2026-01-02', []);
  assert.match(empty, /none/);
  assert.match(empty, /consistent/);
});

test('formatReport: stalled section only when there are stalled issues', () => {
  const without = formatReport('2026-01-02', [pr(1)], 'o/r');
  assert.equal(formatReport('2026-01-02', [pr(1)], 'o/r', []), without);
  assert.ok(!without.includes('Stalled issues'));
  const text = formatReport('2026-01-02', [pr(1)], 'o/r', [{ number: 9, title: 'Fix | it', idleMinutes: 130 }]);
  assert.match(text, /## 止まっているIssue \/ Stalled issues/);
  assert.match(text, /\[#9\]\(https:\/\/github.com\/o\/r\/issues\/9\) Fix \\\| it: 130 分動きなし/);
});
