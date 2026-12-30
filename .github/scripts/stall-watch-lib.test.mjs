import test from 'node:test';
import assert from 'node:assert/strict';
import { decideStall, stallConfig, notifyComment, notifiedIdleMinutes, findSessionUrl, NOTIFY_MARKER } from './stall-watch-lib.mjs';

const MIN = 60000;
const now = Date.parse('2026-01-01T12:00:00Z');
const at = (m) => now - m * MIN;
const human = (m, body = 'hi') => ({ author: 'kiro-agent[bot]', body, createdMs: at(m) });
const notify = (m, author = 'github-actions[bot]') => ({ author, body: `${NOTIFY_MARKER}\nx`, createdMs: at(m) });
const legacyResume = (m) => ({ author: 'github-actions[bot]', body: '/kiro x\n<!-- stall-watch:resume -->', createdMs: at(m) });
const legacyEsc = (m) => ({ author: 'github-actions[bot]', body: '<!-- stall-watch:escalated -->', createdMs: at(m) });
const base = { labels: ['kiro', 'in progress'], comments: [], eventsMs: [], openPrUpdatedMs: null, nowMs: now, thresholdMin: 45 };
const act = (over) => decideStall({ ...base, ...over }).action;

test('no action before the threshold', () => {
  assert.equal(act({ comments: [human(30)] }), 'none');
});

test('notify at the threshold, and only once per stall episode', () => {
  assert.deepEqual(decideStall({ ...base, comments: [human(50)] }), { action: 'notify', idleMinutes: 50 });
  assert.equal(act({ comments: [human(200), notify(100)] }), 'none');
  assert.equal(act({ comments: [human(200), legacyEsc(100)] }), 'none');
});

test('new activity starts a new episode that may notify again', () => {
  assert.equal(act({ comments: [human(300), notify(250), human(60)] }), 'notify');
  assert.equal(act({ comments: [human(300), notify(250), human(20)] }), 'none');
});

test('legacy resume comments never count as activity and never block the notification', () => {
  assert.equal(act({ comments: [human(100), legacyResume(10)] }), 'notify');
});

test('github-actions[bot] comments and events do not reset idleness, even with a personal token', () => {
  assert.equal(act({ comments: [human(100), { author: 'github-actions[bot]', body: 'note', createdMs: at(1) }] }), 'notify');
  assert.equal(act({ comments: [human(100), notify(1, 'owner')] }), 'none'); // marker comments are never activity
});

test('needs-comment and in review are skipped; in progress is required', () => {
  assert.equal(act({ comments: [human(100)], labels: ['in progress', 'needs-comment'] }), 'none');
  assert.equal(act({ comments: [human(100)], labels: ['in progress', 'in review'] }), 'none');
  assert.equal(act({ comments: [human(100)], labels: ['kiro'] }), 'none');
});

test('needs-approval without approved is skipped; with approved it is watched', () => {
  const comments = [human(100)];
  assert.equal(act({ labels: ['kiro', 'in progress', 'needs-approval'], comments }), 'none');
  assert.equal(act({ labels: ['kiro', 'in progress', 'needs-approval', 'approved'], comments }), 'notify');
  assert.equal(act({ labels: ['kiro', 'in progress', 'stalled', 'needs-approval'], comments: [notify(60), human(10)] }), 'recover');
});

test('open PR updates and other events count as activity', () => {
  assert.equal(act({ comments: [human(100)], openPrUpdatedMs: at(10) }), 'none');
  assert.equal(act({ comments: [human(100)], eventsMs: [at(5)] }), 'none');
  assert.equal(act({}), 'none');
});

test('recover when stalled and real activity came after the last stall-watch comment', () => {
  const labels = ['in progress', 'stalled'];
  assert.equal(act({ labels, comments: [human(100), notify(60), human(5)] }), 'recover');
  assert.equal(act({ labels, comments: [human(100), notify(60)] }), 'none');
  assert.equal(act({ labels, comments: [human(100), legacyResume(60), human(5)] }), 'recover');
});

test('stallConfig defaults, minimum and invalid values', () => {
  assert.deepEqual(stallConfig({}), { thresholdMin: 45 });
  assert.deepEqual(stallConfig({ STALL_WATCH_MINUTES: '90' }), { thresholdMin: 90 });
  assert.deepEqual(stallConfig({ STALL_WATCH_MINUTES: '5' }), { thresholdMin: 45 });
  assert.deepEqual(stallConfig({ STALL_WATCH_MINUTES: 'abc' }), { thresholdMin: 45 });
});

test('notification: no /kiro first line, mentions the owner, bilingual, optional session link', () => {
  const e = notifyComment('owner', 130, 'https://app.kiro.dev/session/abc-1');
  assert.ok(e.includes(NOTIFY_MARKER));
  assert.ok(!e.trimStart().startsWith('/kiro'));
  assert.ok(e.split('\n').every((l) => !l.startsWith('/kiro')));
  assert.match(e, /@owner/);
  assert.match(e, /130/);
  assert.match(e, /orchestrator/);
  assert.match(e, /オーケストレーター/);
  assert.match(e, /Session: https:\/\/app\.kiro\.dev\/session\/abc-1/);
  assert.ok(!notifyComment('owner', 5).includes('Session:'));
  assert.equal(notifiedIdleMinutes(e), 130);
  assert.equal(notifiedIdleMinutes('x'), null);
});

test('findSessionUrl returns the latest session link or null', () => {
  const c = (m, b) => ({ author: 'x', body: b, createdMs: at(m) });
  assert.equal(findSessionUrl([c(9, 'https://app.kiro.dev/session/aaa'), c(5, 'https://app.kiro.dev/session/bbb')]), 'https://app.kiro.dev/session/bbb');
  assert.equal(findSessionUrl([c(1, 'none')]), null);
});

import { STALL_MARKER, MARKER } from './kiro-status-lib.mjs';
const silentC = (m) => ({ author: 'github-actions[bot]', body: STALL_MARKER, createdMs: at(m) });
const askedC = (m) => ({ author: 'kiro-agent[bot]', body: `## Q\n${MARKER}`, createdMs: at(m) });

test('needs-comment with a silent-session marker is notified once', () => {
  const labels = ['kiro', 'needs-comment'];
  assert.deepEqual(decideStall({ ...base, labels, comments: [human(300), silentC(200)] }), { action: 'notify', idleMinutes: 300 });
  assert.equal(act({ labels, comments: [human(300), silentC(250), notify(50)] }), 'none');
});

test('needs-comment after a real question from Kiro is skipped', () => {
  const labels = ['kiro', 'needs-comment'];
  assert.equal(act({ labels, comments: [askedC(300)] }), 'none');
  assert.equal(act({ labels, comments: [silentC(400), askedC(300)] }), 'none');
  assert.equal(act({ labels, comments: [askedC(400), silentC(300)] }), 'notify');
  assert.equal(act({ labels, comments: [human(300)] }), 'none');
});

test('kiro issue without in progress is watched only with a silent-session marker', () => {
  assert.equal(act({ labels: ['kiro'], comments: [human(300), silentC(200)] }), 'notify');
  assert.equal(act({ labels: ['kiro'], comments: [human(300)] }), 'none');
  assert.equal(act({ labels: ['kiro', 'in review'], comments: [human(300), silentC(200)] }), 'none');
  assert.equal(act({ labels: ['bug'], comments: [human(300), silentC(200)] }), 'none');
});

test('the silent-session comment itself is not activity', () => {
  assert.equal(decideStall({ ...base, labels: ['kiro'], comments: [human(300), { author: 'someone', body: STALL_MARKER, createdMs: at(10) }] }).idleMinutes, 300);
});
