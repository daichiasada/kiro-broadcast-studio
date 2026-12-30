import test from 'node:test';
import assert from 'node:assert/strict';
import { decideStall, stallConfig, resumeComment, escalateComment, escalatedIdleMinutes, RESUME_MARKER, ESCALATE_MARKER } from './stall-watch-lib.mjs';

const MIN = 60000;
const now = Date.parse('2026-01-01T12:00:00Z');
const at = (m) => now - m * MIN;
const human = (m, body = 'hi') => ({ author: 'kiro-agent[bot]', body, createdMs: at(m) });
const resume = (m, author = 'github-actions[bot]') => ({ author, body: `/kiro x\n${RESUME_MARKER}`, createdMs: at(m) });
const esc = (m) => ({ author: 'github-actions[bot]', body: ESCALATE_MARKER, createdMs: at(m) });
const base = { labels: ['kiro', 'in progress'], comments: [], eventsMs: [], openPrUpdatedMs: null, nowMs: now, thresholdMin: 45, maxRetries: 2 };
const act = (over) => decideStall({ ...base, ...over }).action;

test('no action before the threshold', () => {
  assert.equal(act({ comments: [human(30)] }), 'none');
});

test('resume at the threshold, attempt 1, then attempt 2 after another threshold', () => {
  assert.deepEqual(decideStall({ ...base, comments: [human(50)] }), { action: 'resume', attempt: 1, idleMinutes: 50 });
  assert.equal(act({ comments: [human(100), resume(30)] }), 'none');
  assert.deepEqual(decideStall({ ...base, comments: [human(100), resume(50)] }), { action: 'resume', attempt: 2, idleMinutes: 100 });
});

test('escalate after retries are exhausted and the threshold passed, only once', () => {
  assert.equal(act({ comments: [human(200), resume(120), resume(50)] }), 'escalate');
  assert.equal(act({ comments: [human(200), resume(120), resume(30)] }), 'none');
  assert.equal(act({ comments: [human(200), resume(120), resume(50), esc(10)] }), 'none');
  assert.equal(act({ comments: [human(60)], maxRetries: 0 }), 'escalate');
});

test('github-actions[bot] comments and events do not reset idleness, even with a personal token', () => {
  assert.equal(act({ comments: [human(100), { author: 'github-actions[bot]', body: 'note', createdMs: at(1) }] }), 'resume');
  assert.equal(act({ comments: [human(100), resume(1, 'owner')] }), 'none'); // resume just posted by the owner token: waits a threshold
  assert.equal(act({ comments: [human(100), resume(50, 'owner')] }), 'resume');
});

test('real activity resets the attempts', () => {
  assert.deepEqual(decideStall({ ...base, comments: [human(200), resume(150), resume(100), human(50)] }), { action: 'resume', attempt: 1, idleMinutes: 50 });
  assert.equal(act({ comments: [human(200), resume(150), resume(100), human(10)] }), 'none');
});

test('needs-comment and in review are skipped; in progress is required', () => {
  assert.equal(act({ comments: [human(100)], labels: ['in progress', 'needs-comment'] }), 'none');
  assert.equal(act({ comments: [human(100)], labels: ['in progress', 'in review'] }), 'none');
  assert.equal(act({ comments: [human(100)], labels: ['kiro'] }), 'none');
});

test('needs-approval without approved is skipped; with approved it is watched', () => {
  const comments = [human(100)];
  assert.equal(act({ labels: ['kiro', 'in progress', 'needs-approval'], comments }), 'none');
  assert.equal(act({ labels: ['kiro', 'in progress', 'needs-approval', 'approved'], comments }), 'resume');
  assert.equal(act({ labels: ['kiro', 'in progress', 'stalled', 'needs-approval'], comments: [resume(60), human(10)] }), 'recover');
});

test('open PR updates and other events count as activity', () => {
  assert.equal(act({ comments: [human(100)], openPrUpdatedMs: at(10) }), 'none');
  assert.equal(act({ comments: [human(100)], eventsMs: [at(5)] }), 'none');
  assert.equal(act({}), 'none');
});

test('recover when stalled and real activity came after the last stall-watch comment', () => {
  const labels = ['in progress', 'stalled'];
  assert.equal(act({ labels, comments: [human(100), resume(60), human(5)] }), 'recover');
  assert.equal(act({ labels, comments: [human(100), esc(60)] }), 'none');
});

test('stallConfig defaults, minimums and invalid values', () => {
  assert.deepEqual(stallConfig({}), { thresholdMin: 45, maxRetries: 2 });
  assert.deepEqual(stallConfig({ STALL_WATCH_MINUTES: '90', STALL_WATCH_MAX_RETRIES: '0' }), { thresholdMin: 90, maxRetries: 0 });
  assert.deepEqual(stallConfig({ STALL_WATCH_MINUTES: '5', STALL_WATCH_MAX_RETRIES: '-1' }), { thresholdMin: 45, maxRetries: 2 });
  assert.deepEqual(stallConfig({ STALL_WATCH_MINUTES: 'abc', STALL_WATCH_MAX_RETRIES: '' }), { thresholdMin: 45, maxRetries: 2 });
});

test('comments: resume starts with /kiro, escalation mentions the owner and states the limitation', () => {
  const r = resumeComment(1, 2, 50);
  assert.ok(r.split('\n')[0].startsWith('/kiro'));
  assert.ok(r.includes(RESUME_MARKER));
  assert.match(r, /Automatic resume 1\/2/);
  const e = escalateComment('owner', 130, 2);
  assert.ok(e.includes(ESCALATE_MARKER));
  assert.match(e, /@owner/);
  assert.match(e, /app\.kiro\.dev/);
  assert.match(e, /ignored by the Kiro app/);
  assert.equal(escalatedIdleMinutes(e), 130);
  assert.equal(escalatedIdleMinutes('x'), null);
});

import { STALL_MARKER, MARKER } from './kiro-status-lib.mjs';
const silentC = (m) => ({ author: 'github-actions[bot]', body: STALL_MARKER, createdMs: at(m) });
const askedC = (m) => ({ author: 'kiro-agent[bot]', body: `## Q\n${MARKER}`, createdMs: at(m) });

test('needs-comment with a silent-session marker is resumed, then escalated', () => {
  const labels = ['kiro', 'needs-comment'];
  assert.deepEqual(decideStall({ ...base, labels, comments: [human(300), silentC(200)] }), { action: 'resume', attempt: 1, idleMinutes: 300 });
  assert.equal(act({ labels, comments: [human(300), silentC(250), resume(120), resume(50)] }), 'escalate');
});

test('needs-comment after a real question from Kiro is skipped', () => {
  const labels = ['kiro', 'needs-comment'];
  assert.equal(act({ labels, comments: [askedC(300)] }), 'none');
  assert.equal(act({ labels, comments: [silentC(400), askedC(300)] }), 'none');
  assert.equal(act({ labels, comments: [askedC(400), silentC(300)] }), 'resume');
  assert.equal(act({ labels, comments: [human(300)] }), 'none');
});

test('kiro issue without in progress is watched only with a silent-session marker', () => {
  assert.equal(act({ labels: ['kiro'], comments: [human(300), silentC(200)] }), 'resume');
  assert.equal(act({ labels: ['kiro'], comments: [human(300)] }), 'none');
  assert.equal(act({ labels: ['kiro', 'in review'], comments: [human(300), silentC(200)] }), 'none');
  assert.equal(act({ labels: ['bug'], comments: [human(300), silentC(200)] }), 'none');
});

test('the silent-session comment itself is not activity', () => {
  assert.equal(decideStall({ ...base, labels: ['kiro'], comments: [human(300), { author: 'someone', body: STALL_MARKER, createdMs: at(10) }] }).idleMinutes, 300);
});
