import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  parseBacklog, normalizeTitle, similarity, isNovel, pickNextIdea, remainingIdeas, loopLimits, loopEnabled, decideLoop,
  ideateAllowed, addedRowTitles, addedNovelRow, buildIssue, buildIdeateIssue, ideateHistory, countStartedToday,
  countOpenLoopIssues, loopPrCiConclusions, doneIdeaIds,
} from './factory-loop-lib.mjs';

const backlog = readFileSync(new URL('../../.kiro/specs/backlog/alive-world.md', import.meta.url), 'utf8');
const ideas = parseBacklog(backlog);
const byId = (id) => ideas.find((i) => i.id === id);
const loopIssue = (o) => ({ number: 1, labels: [{ name: 'factory-loop' }], ...o });

test('parseBacklog reads the 12 real ideas with needs, effort and criteria', () => {
  assert.equal(ideas.length, 12);
  assert.deepEqual(ideas.map((i) => i.id), Array.from({ length: 12 }, (_, i) => `A${i + 1}`));
  assert.equal(byId('A1').title, 'Day and night in Tokyo time');
  assert.equal(byId('A1').effort, 'S');
  assert.deepEqual(byId('A2').needs, ['A1']);
  assert.deepEqual(byId('A11').needs, ['A6']);
  assert.deepEqual(byId('A12').needs, ['A6', 'media/']);
  for (const i of ideas) {
    assert.match(i.criteria, /SHALL/, `${i.id} has criteria`);
    assert.notEqual(i.intent, '', `${i.id} has intent`);
  }
});

test('similarity and isNovel reject near-duplicates and accept new titles', () => {
  assert.deepEqual(normalizeTitle('Day-and night, in Tokyo!'), ['day', 'and', 'night', 'in', 'tokyo']);
  assert.equal(similarity('a b', 'a b'), 1);
  assert.equal(similarity('', 'a'), 0);
  const known = ideas.map((i) => i.title);
  assert.equal(isNovel('Day and night in Tokyo', known), false);
  assert.equal(isNovel('Kiros sing a jingle at the top of the hour', known), true);
  assert.equal(isNovel('x y', ['x y z'], 0.9), true);
});

test('pickNextIdea starts with A1 and skips ideas whose Needs are not done', () => {
  assert.equal(pickNextIdea({ ideas, issues: [], prs: [] }).id, 'A1');
  // A1 started (open issue) but not merged: A2 waits, A3 is next.
  const issues = [loopIssue({ title: 'Kiro is alive: A1 x', body: 'backlog A1', state: 'open' })];
  assert.equal(pickNextIdea({ ideas, issues, prs: [] }).id, 'A3');
  // A1 merged: A2 becomes available (it comes before A3).
  const prs = [{ title: 'feat: sky', body: 'Closes #7. backlog A1', merged: true }];
  assert.equal(pickNextIdea({ ideas, issues, prs }).id, 'A2');
});

test('pickNextIdea does not confuse A1 with A10 and returns null when all are used', () => {
  const issues = [loopIssue({ title: 't', body: 'backlog A10' })];
  assert.equal(pickNextIdea({ ideas, issues, prs: [] }).id, 'A1');
  const used = ideas.map((i) => ({ title: `t ${i.id}`, body: `backlog ${i.id}`, merged: true }));
  assert.equal(pickNextIdea({ ideas, issues: [], prs: used }), null);
  assert.deepEqual(remainingIdeas({ ideas, issues: [], prs: used }), []);
});

test('pickNextIdea returns null (waiting) when only dependent ideas remain', () => {
  const used = ideas.filter((i) => !['A11', 'A12'].includes(i.id) && i.id !== 'A6')
    .map((i) => ({ title: i.id, body: `backlog ${i.id}`, merged: true }));
  // A6 neither used nor merged, A11 and A12 need A6.
  const left = pickNextIdea({ ideas, issues: [], prs: used });
  assert.equal(left.id, 'A6');
  const issues = [loopIssue({ title: 'A6', body: 'backlog A6', state: 'open' })];
  assert.equal(pickNextIdea({ ideas, issues, prs: used }), null);
});

test('loopLimits defaults, overrides and garbage', () => {
  assert.deepEqual(loopLimits({}), { daily: 3, maxOpenPrs: 2, maxOpenIssues: 2 });
  assert.deepEqual(loopLimits({ FACTORY_LOOP_DAILY_LIMIT: '5', FACTORY_LOOP_MAX_OPEN_PRS: '1' }), { daily: 5, maxOpenPrs: 1, maxOpenIssues: 2 });
  assert.deepEqual(loopLimits({ FACTORY_LOOP_DAILY_LIMIT: 'x', FACTORY_LOOP_MAX_OPEN_PRS: '0' }), { daily: 3, maxOpenPrs: 2, maxOpenIssues: 2 });
  assert.deepEqual(loopLimits({ FACTORY_LOOP_DAILY_LIMIT: '-4', FACTORY_LOOP_MAX_OPEN_PRS: '', FACTORY_LOOP_MAX_OPEN_ISSUES: '3' }), { daily: 3, maxOpenPrs: 2, maxOpenIssues: 3 });
});

test('loop is disabled unless FACTORY_LOOP_ENABLED is exactly true', () => {
  assert.equal(loopEnabled({}), false);
  assert.equal(loopEnabled({ FACTORY_LOOP_ENABLED: 'TRUE' }), false);
  assert.equal(loopEnabled({ FACTORY_LOOP_ENABLED: '1' }), false);
  assert.equal(loopEnabled({ FACTORY_LOOP_ENABLED: 'true' }), true);
});

const ready = () => ({
  enabled: true, startedToday: 0, openLoopPrs: 0, openLoopIssues: 0, recentCiRuns: ['success', 'success'], recentLoopPrCiRuns: ['success', 'success'],
  idea: byId('A1'), limits: loopLimits({}),
});

test('decideLoop: ok when every condition passes', () => {
  const v = decideLoop(ready());
  assert.equal(v.start, true);
  assert.equal(v.code, 'ok');
});

test('decideLoop: disabled by default, even with everything else ready', () => {
  const v = decideLoop({ ...ready(), enabled: undefined });
  assert.equal(v.start, false);
  assert.equal(v.code, 'disabled');
  assert.match(v.reason, / \/ .*[ぁ-ん]/);
  assert.equal(decideLoop({ idea: byId('A1') }).code, 'disabled');
});

test('decideLoop: brake-ci on two failures on main, one failure is not enough', () => {
  assert.equal(decideLoop({ ...ready(), recentCiRuns: ['failure', 'timed_out'] }).code, 'brake-ci');
  assert.equal(decideLoop({ ...ready(), recentCiRuns: ['failure', 'success'] }).code, 'ok');
});

test('decideLoop: brake-ci on two failed factory PR runs', () => {
  const v = decideLoop({ ...ready(), recentLoopPrCiRuns: ['failure', 'failure'] });
  assert.equal(v.code, 'brake-ci');
  assert.match(v.reason, /factory\/\*/);
  assert.equal(decideLoop({ ...ready(), recentLoopPrCiRuns: ['failure'] }).code, 'ok');
});

test('decideLoop: issue-cap stops a pile of open loop issues that never got a PR', () => {
  const v = decideLoop({ ...ready(), openLoopIssues: 2 });
  assert.equal(v.code, 'issue-cap');
  assert.match(v.reason, / \/ .*[ぁ-ん]/);
  assert.equal(decideLoop({ ...ready(), openLoopIssues: 1 }).code, 'ok');
});

test('decideLoop: pr-cap, daily-cap and no-idea, each failing then passing', () => {
  assert.equal(decideLoop({ ...ready(), openLoopPrs: 2 }).code, 'pr-cap');
  assert.equal(decideLoop({ ...ready(), openLoopPrs: 1 }).code, 'ok');
  assert.equal(decideLoop({ ...ready(), startedToday: 3 }).code, 'daily-cap');
  assert.equal(decideLoop({ ...ready(), startedToday: 2 }).code, 'ok');
  assert.equal(decideLoop({ ...ready(), idea: null }).code, 'no-idea');
});

test('decideLoop checks in order: disabled, brake-ci, pr-cap, issue-cap, daily-cap, no-idea', () => {
  const worst = { ...ready(), recentCiRuns: ['failure', 'failure'], openLoopPrs: 9, openLoopIssues: 9, startedToday: 9, idea: null };
  assert.equal(decideLoop({ ...worst, enabled: false }).code, 'disabled');
  assert.equal(decideLoop(worst).code, 'brake-ci');
  assert.equal(decideLoop({ ...worst, recentCiRuns: [] }).code, 'pr-cap');
  assert.equal(decideLoop({ ...worst, recentCiRuns: [], openLoopPrs: 0 }).code, 'issue-cap');
  assert.equal(decideLoop({ ...worst, recentCiRuns: [], openLoopPrs: 0, openLoopIssues: 0 }).code, 'daily-cap');
  assert.equal(decideLoop({ ...worst, recentCiRuns: [], openLoopPrs: 0, openLoopIssues: 0, startedToday: 0 }).code, 'no-idea');
});

test('ideateAllowed: one open ideate blocks, two fruitless closed ones mean the well is dry', () => {
  assert.equal(ideateAllowed({ ideateIssues: [] }), true);
  assert.equal(ideateAllowed({}), true);
  assert.equal(ideateAllowed({ ideateIssues: [{ state: 'open', fruitful: false }] }), false);
  assert.equal(ideateAllowed({ ideateIssues: [{ state: 'closed', fruitful: false }] }), true);
  assert.equal(ideateAllowed({ ideateIssues: [{ state: 'closed', fruitful: false }, { state: 'closed', fruitful: false }] }), false);
  assert.equal(ideateAllowed({ ideateIssues: [{ state: 'closed', fruitful: false }, { state: 'closed', fruitful: true }] }), true);
  // Older fruitless issues do not matter once the latest is fruitful.
  assert.equal(ideateAllowed({ ideateIssues: [{ state: 'closed', fruitful: true }, { state: 'closed', fruitful: false }, { state: 'closed', fruitful: false }] }), true);
});

test('addedNovelRow needs a new row that passes isNovel', () => {
  const patch = '@@\n+| A13 | Kiros sing a jingle at the top of the hour | S | R15 |\n+++ x\n context';
  assert.deepEqual(addedRowTitles(patch), ['Kiros sing a jingle at the top of the hour']);
  const known = ideas.map((i) => i.title);
  assert.equal(addedNovelRow(patch, [...known, 'Kiros sing a jingle at the top of the hour']), true);
  const dup = '+| A13 | Day and night in Tokyo time again | S | R15 |';
  assert.equal(addedNovelRow(dup, known), false);
  assert.equal(addedNovelRow('+just text', known), false);
});

test('buildIssue is bilingual, labelled, references the backlog id and forbids merging', () => {
  const idea = byId('A1');
  const { title, body, labels } = buildIssue(idea);
  assert.ok(labels.includes('factory-loop') && labels.includes('kiro') && labels.includes('factory'));
  assert.match(title, /A1/);
  assert.match(body, /backlog A1/);
  assert.match(body, /[ぁ-ん]/);
  assert.match(body, /Do not merge/);
  assert.match(body, /マージしない/);
  assert.match(body, /Spec change: needs owner approval/);
  assert.match(body, /brand\.md/);
  assert.match(body, /edu-accessibility\.md/);
  assert.match(body, /edu-writing-style\.md/);
  assert.match(body, /factory\/<issue-number>-<short-slug>/);
  assert.match(body, /1\. WHEN the Tokyo hour changes THEN/);
  assert.match(body, /2\. The colour change SHALL/);
  assert.ok(!/\u2014/.test(body + title), 'no em dash');
});

test('buildIdeateIssue asks for new rows as a spec change and carries the ideate marker', () => {
  const { body, labels } = buildIdeateIssue();
  assert.ok(labels.includes('factory-loop'));
  assert.match(body, /backlog ideate/);
  assert.match(body, /Spec change: needs owner approval/);
  assert.match(body, /alive-world\.md/);
  assert.match(body, /[ぁ-ん]/);
  assert.ok(!/\u2014/.test(body), 'no em dash');
});

test('a merged PR that closes the loop issue releases a dependency, without "backlog A<n>" in the PR', () => {
  const issues = [loopIssue({ number: 7, title: 'Kiro is alive: A1 x', body: '## Spec reference\nbacklog A1', state: 'closed' })];
  const prs = [{ number: 20, title: 'feat: sky', body: 'Closes: #7', merged: true }];
  assert.deepEqual([...doneIdeaIds({ ideas, issues, prs })], ['A1']);
  assert.equal(pickNextIdea({ ideas, issues, prs }).id, 'A2');
  // Not merged: A2 keeps waiting.
  assert.equal(pickNextIdea({ ideas, issues, prs: [{ ...prs[0], merged: false }] }).id, 'A3');
  // A merged PR for another issue does not release it.
  assert.equal(pickNextIdea({ ideas, issues, prs: [{ ...prs[0], body: 'Closes #8' }] }).id, 'A3');
});

test('a non-loop issue or an unlabelled mention does not use up an idea', () => {
  const talk = [{ number: 3, title: 'discussion', body: 'maybe backlog A1 someday', labels: [{ name: 'question' }], state: 'open' }];
  assert.equal(pickNextIdea({ ideas, issues: talk, prs: [] }).id, 'A1');
});

test('countStartedToday and countOpenLoopIssues read label forms (object and string)', () => {
  const start = Date.parse('2026-01-02T00:00:00+09:00');
  const issues = [
    { labels: [{ name: 'factory-loop' }], created_at: '2026-01-02T01:00:00+09:00', state: 'open' },
    { labels: ['factory-loop'], created_at: '2026-01-02T00:00:00+09:00', state: 'closed' },
    { labels: ['factory-loop'], created_at: '2026-01-01T23:59:59+09:00', state: 'open' },
    { labels: [{ name: 'factory' }], created_at: '2026-01-02T02:00:00+09:00', state: 'open' },
    { created_at: '2026-01-02T02:00:00+09:00', state: 'open' },
  ];
  assert.equal(countStartedToday(issues, start), 2);
  assert.equal(countOpenLoopIssues(issues), 2);
});

test('loopPrCiConclusions keeps factory/* branches, one per branch, skipping cancelled and skipped', () => {
  const runs = [
    { head_branch: 'main', conclusion: 'failure' },
    { head_branch: 'factory/1-a', conclusion: 'failure' },
    { head_branch: 'factory/1-a', conclusion: 'failure' },
    { head_branch: 'factory/2-b', conclusion: 'cancelled' },
    { head_branch: 'factory/3-c', conclusion: 'success' },
  ];
  assert.deepEqual(loopPrCiConclusions(runs), ['failure', 'success']);
  assert.deepEqual(loopPrCiConclusions([{ head_branch: 'feature/x', conclusion: 'failure' }]), []);
});

test('ideateHistory: open, fruitful, fruitless and a failed lookup', () => {
  const known = ideas.map((i) => i.title);
  const mk = (n, state, created) => loopIssue({ number: n, state, created_at: created, body: 'backlog ideate', title: `ideate ${n}` });
  const issues = [mk(10, 'closed', '2026-01-01T00:00:00Z'), mk(11, 'closed', '2026-01-02T00:00:00Z'), mk(12, 'open', '2026-01-03T00:00:00Z'),
    loopIssue({ number: 13, body: 'backlog A1', created_at: '2026-01-04T00:00:00Z', state: 'open' })];
  const prs = [{ number: 30, merged: true, body: 'Fixes #11', title: 'add ideas' }, { number: 32, merged: true, body: 'resolved: #10', title: 'more' }];
  const patch = '+| A13 | Kiros sing a jingle at the top of the hour | S | R15 |';
  const calls = [];
  const h = ideateHistory({ issues, prs, backlogTitles: known, fetchBacklogPatch: (n) => { calls.push(n); if (n === 31) throw new Error('boom\nmore'); return patch; }, warn: (m) => calls.push(m) });
  assert.deepEqual(h.map((x) => x.state), ['open', 'closed', 'closed']); // latest first, non-ideate issue ignored
  assert.deepEqual(h.map((x) => x.fruitful), [false, true, false]); // #10 is third: only the latest two are looked up
  assert.deepEqual(calls.filter((c) => typeof c === 'number'), [30]);
  const failing = ideateHistory({ issues, prs: [{ ...prs[0], number: 31 }], backlogTitles: known, fetchBacklogPatch: (n) => { throw new Error('boom\nmore'); }, warn: (m) => calls.push(m) });
  assert.equal(failing[1].fruitful, false);
  assert.ok(calls.some((c) => /counted as fruitless\): boom$/.test(String(c))));
  // No merged closing PR: fruitless without a lookup.
  const none = ideateHistory({ issues: [mk(10, 'closed', '2026-01-01T00:00:00Z')], prs: [], backlogTitles: known, fetchBacklogPatch: () => { throw new Error('unused'); } });
  assert.deepEqual(none, [{ state: 'closed', fruitful: false }]);
});
