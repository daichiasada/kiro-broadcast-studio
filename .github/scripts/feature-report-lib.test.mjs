import test from 'node:test';
import assert from 'node:assert/strict';
import { reportSinceMs, DEFAULT_REPORT_SINCE, reportMarker, extractChange, extractScreenshots, neutralizeMentions, linkedIssues, buildReport } from './feature-report-lib.mjs';

const body = (shot) => `## 変更内容 / Change
<!-- hidden -->
Added awnings @owner and doors.

## スクリーンショット / Screenshots (#33)
${shot}

## 戻し方 / How to revert
revert`;

test('marker names the PR', () => {
  assert.equal(reportMarker(7), '<!-- feature-report:pr-7 -->');
});

test('extractChange takes the Change section, drops comments, limits length', () => {
  assert.equal(extractChange(body('N/A')), 'Added awnings @owner and doors.');
  assert.equal(extractChange(''), '');
  assert.equal(extractChange(`## Change\n${'x'.repeat(2000)}`).length, 803);
});

test('extractScreenshots allows GitHub hosts only and caps at 3', () => {
  const ok = 'https://github.com/user-attachments/assets/abc';
  const ok2 = 'https://user-images.githubusercontent.com/1/a.png';
  assert.deepEqual(extractScreenshots(body(`![a](${ok})\n<img width="1" src="${ok2}">`)), [ok, ok2]);
  assert.deepEqual(extractScreenshots(body('![a](https://evil.example/a.png)')), []);
  assert.deepEqual(extractScreenshots(body('![a](http://github.com/a.png)')), []);
  assert.deepEqual(extractScreenshots(body('![a](https://evilgithubusercontent.com/a.png)')), []);
  assert.deepEqual(extractScreenshots(body('N/A')), []);
  const many = [1, 2, 3, 4].map((i) => `![a](https://github.com/user-attachments/assets/${i})`).join('\n');
  assert.equal(extractScreenshots(body(many)).length, 3);
});

test('neutralizeMentions inserts a zero-width space', () => {
  assert.equal(neutralizeMentions('@a and @org/team'), '@\u200ba and @\u200borg/team');
});

test('linkedIssues: closing keyword is feature, Refs only is spec', () => {
  assert.deepEqual(linkedIssues({ body: 'Closes #5\nRefs #6\nRefs #5' }), [{ number: 5, kind: 'feature' }, { number: 6, kind: 'spec' }]);
  assert.deepEqual(linkedIssues({ body: 'Refs #9', headRef: 'spec/x' }), [{ number: 9, kind: 'spec' }]);
  assert.deepEqual(linkedIssues({ body: '', headRef: 'factory/12-foo' }), [{ number: 12, kind: 'feature' }]);
  assert.deepEqual(linkedIssues({ body: '<!-- Closes #123 -->' }), []);
  assert.deepEqual(linkedIssues({}), []);
});

test('buildReport: feature, bilingual, marker, no pings, allowed screenshot', () => {
  const shot = 'https://github.com/user-attachments/assets/abc';
  const text = buildReport({ pr: { number: 7, title: 'Doors @bob', html_url: 'https://github.com/o/r/pull/7', body: body(`![a](${shot})`) }, kind: 'feature' });
  assert.ok(text.startsWith('<!-- feature-report:pr-7 -->'));
  assert.match(text, /## 機能を追加しました \/ Feature merged/);
  assert.match(text, /\[#7 Doors @\u200bbob\]\(https:\/\/github.com\/o\/r\/pull\/7\)/);
  assert.ok(text.includes(`![screenshot](${shot})`));
  assert.ok(!/@(?!\u200b)/.test(text));
  assert.match(text, /Production deploy follows/);
});

test('buildReport: spec kind and empty body', () => {
  const text = buildReport({ pr: { number: 8, title: 't', html_url: 'u', body: '' }, kind: 'spec' });
  assert.match(text, /## 仕様PRがマージされました \/ Spec PR merged/);
  assert.match(text, /スクリーンショットなし \/ no screenshot/);
  assert.match(text, /記載なし \/ not written/);
});

test('reportSinceMs: never earlier than the fixed cutoff', () => {
  const cut = Date.parse(DEFAULT_REPORT_SINCE);
  const now = cut + 3600_000; // one hour after go-live; 48h window would reach back before it
  assert.equal(reportSinceMs({ now }), cut);
  assert.equal(reportSinceMs({ now, lookbackHours: '9999' }), cut);
});

test('reportSinceMs: lookback wins once it is newer than the cutoff', () => {
  const now = Date.parse('2027-01-10T00:00:00Z');
  assert.equal(reportSinceMs({ now, lookbackHours: '24' }), now - 24 * 3600_000);
  assert.equal(reportSinceMs({ now, lookbackHours: 'x' }), now - 48 * 3600_000);
});

test('reportSinceMs: REPORT_SINCE overrides; invalid falls back to default', () => {
  const now = Date.parse('2026-12-29T12:00:00Z');
  assert.equal(reportSinceMs({ now, reportSince: '2026-12-29T11:30:00Z' }), Date.parse('2026-12-29T11:30:00Z'));
  assert.equal(reportSinceMs({ now, reportSince: 'garbage' }), Date.parse(DEFAULT_REPORT_SINCE));
});
