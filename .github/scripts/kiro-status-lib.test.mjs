import test from 'node:test';
import assert from 'node:assert/strict';
import { onComment, detectStall, sessionUrl, stallComment, MARKER, STALL_MARKER, KIRO_BOT, LABEL } from './kiro-status-lib.mjs';

const MIN = 60000;
const now = Date.parse('2026-01-01T12:00:00Z');
const at = (m) => now - m * MIN;
const start = (m) => ({ author: KIRO_BOT, body: 'Taking a look <a href="https://app.kiro.dev/session/abc-123">', createdMs: at(m) });
const owner = (m, body) => ({ author: 'owner', body, createdMs: at(m) });
const base = { labels: ['kiro'], eventsMs: [], openPrUpdatedMs: null };

test('onComment: marker adds the label and drops in progress', () => {
  assert.deepEqual(onComment({ author: 'owner', body: `## 確認事項\n${MARKER}` }), { add: [LABEL], remove: ['in progress'] });
});

test('onComment: /kiro or a new session removes the label; other comments do nothing', () => {
  assert.deepEqual(onComment({ author: 'owner', body: '/kiro 続けて' }), { add: [], remove: [LABEL] });
  assert.deepEqual(onComment({ author: KIRO_BOT, body: 'Taking a look' }), { add: [], remove: [LABEL] });
  assert.deepEqual(onComment({ author: 'owner', body: 'note: see /kiro later' }), { add: [], remove: [] });
});

test('sessionUrl extracts the app.kiro.dev link', () => {
  assert.equal(sessionUrl(start(0).body), 'https://app.kiro.dev/session/abc-123');
  assert.equal(sessionUrl('none'), null);
});

test('detectStall: idle session past the threshold', () => {
  const r = detectStall({ ...base, comments: [owner(100, '/kiro go'), start(99)] }, now);
  assert.deepEqual(r, { sessionUrl: 'https://app.kiro.dev/session/abc-123', idleMinutes: 99 });
});

test('detectStall: recent activity, open PR, label present, or no session -> null', () => {
  assert.equal(detectStall({ ...base, comments: [start(30)] }, now), null);
  assert.equal(detectStall({ ...base, comments: [start(99)], eventsMs: [at(10)] }, now), null);
  assert.equal(detectStall({ ...base, comments: [start(99)], openPrUpdatedMs: at(98) }, now), null);
  assert.equal(detectStall({ ...base, labels: ['kiro', LABEL], comments: [start(99)] }, now), null);
  assert.equal(detectStall({ ...base, comments: [owner(99, 'hi')] }, now), null);
});

test('detectStall: issues labelled stalled belong to stall-watch', () => {
  assert.equal(detectStall({ ...base, labels: ['kiro', 'stalled'], comments: [start(99)] }, now), null);
});

test('detectStall: an open PR older than the session does not hide a stall', () => {
  assert.ok(detectStall({ ...base, comments: [start(99)], openPrUpdatedMs: at(500) }, now));
});

test('detectStall: once per session (stall comment or a newer /kiro)', () => {
  assert.equal(detectStall({ ...base, comments: [start(200), { author: 'bot', body: STALL_MARKER, createdMs: at(100) }] }, now), null);
  assert.equal(detectStall({ ...base, comments: [start(200), owner(150, '/kiro again')] }, now), null);
});

test('detectStall: Kiro comments after the start count as activity', () => {
  assert.equal(detectStall({ ...base, comments: [start(200), owner(20, `question ${MARKER}`)] }, now), null);
});

test('stallComment is bilingual, carries the marker and the link', () => {
  const t = stallComment({ sessionUrl: 'https://app.kiro.dev/session/x', idleMinutes: 75 });
  assert.match(t, /Kiroのセッションが止まったようです/);
  assert.match(t, /seems to have stopped/);
  assert.ok(t.startsWith(STALL_MARKER));
  assert.match(t, /app\.kiro\.dev\/session\/x/);
});
