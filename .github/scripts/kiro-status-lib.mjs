// Pure rules for the needs-comment label: tells the owner that a Kiro cloud session has stopped and waits for a
// /kiro comment. No I/O here, so the rules are unit-tested.

export const LABEL = 'needs-comment';
export const KIRO_BOT = 'kiro-agent[bot]';
/** Hidden marker Kiro puts in a comment when it stops to ask the owner something (see AGENTS.md). */
export const MARKER = '<!-- kiro:needs-comment -->';
/** Marker on the comment this workflow posts, so it is posted once per session. */
export const STALL_MARKER = '<!-- kiro-status:stalled -->';

const isKiroCommand = (body) => /^\s*\/kiro\b/i.test(body ?? '');

/**
 * Decides label changes for one new comment.
 * Returns { add: [], remove: [] }.
 */
export function onComment({ body, author }) {
  if (author === KIRO_BOT) return { add: [], remove: [LABEL] }; // a session (re)started
  if ((body ?? '').includes(MARKER)) return { add: [LABEL], remove: ['in progress'] };
  if (isKiroCommand(body)) return { add: [], remove: [LABEL] };
  return { add: [], remove: [] };
}

/** The app.kiro.dev session link from the Kiro bot's start comment, or null. */
export function sessionUrl(body) {
  const m = /https:\/\/app\.kiro\.dev\/session\/[A-Za-z0-9-]+/.exec(body ?? '');
  return m ? m[0] : null;
}

/**
 * Decides whether a Kiro session on an issue has stopped without saying so.
 * comments: [{ author, body, createdMs }] oldest first. eventsMs: times of other issue activity (labels,
 * linked PRs, PR commits). openPrUpdatedMs: latest update of an open PR that references the issue, or null.
 * Returns null, or { sessionUrl, idleMinutes } when the label should be added.
 */
export function detectStall({ labels, comments, eventsMs, openPrUpdatedMs }, nowMs, stallMinutes = 60) {
  if (labels.includes(LABEL) || labels.includes('stalled')) return null; // stall-watch owns `stalled` issues
  let start = -1;
  comments.forEach((c, i) => { if (c.author === KIRO_BOT) start = i; });
  if (start < 0) return null; // Kiro never ran here
  const after = comments.slice(start + 1);
  if (after.some((c) => (c.body ?? '').includes(STALL_MARKER) || isKiroCommand(c.body))) return null;
  const startMs = comments[start].createdMs;
  // The session ended with a PR that is waiting for review: that is "in review", not "stopped".
  if (openPrUpdatedMs != null && openPrUpdatedMs >= startMs) return null;
  const last = Math.max(startMs, ...after.map((c) => c.createdMs), ...eventsMs.filter((t) => t >= startMs));
  const idleMinutes = Math.floor((nowMs - last) / 60000);
  if (idleMinutes < stallMinutes) return null;
  return { sessionUrl: sessionUrl(comments[start].body), idleMinutes };
}

export function stallComment({ sessionUrl: url, idleMinutes }) {
  const link = url ? `\n\nセッション / Session: ${url}` : '';
  return `${STALL_MARKER}
**Kiroのセッションが止まったようです / The Kiro session seems to have stopped**

最後の動きから ${idleMinutes} 分たちましたが、PRも確認事項もありません。続けるには \`/kiro\` で始まるコメントを書いてください(例: \`/kiro 作業を続けて\`)。ラベル \`${LABEL}\` はそのコメントで外れます。
No PR and no question after ${idleMinutes} minutes of no activity. Comment starting with \`/kiro\` to continue (for example \`/kiro continue\`). That comment removes the \`${LABEL}\` label.${link}`;
}
