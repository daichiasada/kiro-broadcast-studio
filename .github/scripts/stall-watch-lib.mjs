// Pure rules for stall-watch: finds stalled Issues (`in progress`, or a silent Kiro session) and notifies the owner
// once per stall episode. It never posts /kiro: the Kiro app ignores /kiro comments written by bots. No I/O here,
// so the rules are unit-tested.

export const STALLED_LABEL = 'stalled';
export const NOTIFY_MARKER = '<!-- stall-watch:notify -->';
// Markers of the earlier auto-resume version; old comments are still recognised so they never count as activity.
export const LEGACY_MARKERS = ['<!-- stall-watch:resume -->', '<!-- stall-watch:escalated -->'];
export const ACTIONS_BOT = 'github-actions[bot]';

import { MARKER as ASKED_MARKER, STALL_MARKER as SILENT_MARKER, sessionUrl } from './kiro-status-lib.mjs';

const MIN = 60000;

const positiveInt = (v, fallback, min) => {
  const n = Number.parseInt(String(v ?? '').trim(), 10);
  return Number.isInteger(n) && n >= min ? n : fallback;
};

/** thresholdMin (default 45, minimum 15) from STALL_WATCH_MINUTES. */
export function stallConfig(env = {}) {
  return { thresholdMin: positiveInt(env.STALL_WATCH_MINUTES, 45, 15) };
}

const isNotify = (c) => (c.body ?? '').includes(NOTIFY_MARKER);
const hasMarker = (c) => isNotify(c) || LEGACY_MARKERS.some((m) => (c.body ?? '').includes(m));
/** Comments from this workflow never count as activity, even when posted with a personal token. */
const isReal = (c) => c.author !== ACTIONS_BOT && !hasMarker(c) && !(c.body ?? '').includes(SILENT_MARKER);

/**
 * True when the latest kiro-status comment is the silent-session marker (kiro-status:stalled), not a question from
 * Kiro (kiro:needs-comment). A silent session is reported; a real question waits for the owner.
 */
export function silentSession(comments = []) {
  const status = comments
    .filter((c) => (c.body ?? '').includes(SILENT_MARKER) || (c.body ?? '').includes(ASKED_MARKER))
    .sort((a, b) => a.createdMs - b.createdMs);
  const last = status[status.length - 1];
  return !!last && (last.body ?? '').includes(SILENT_MARKER) && !(last.body ?? '').includes(ASKED_MARKER);
}

/** The app.kiro.dev session link found in any comment (the latest one wins), or null. */
export function findSessionUrl(comments = []) {
  const urls = [...comments].sort((a, b) => a.createdMs - b.createdMs).map((c) => sessionUrl(c.body)).filter(Boolean);
  return urls.length ? urls[urls.length - 1] : null;
}

/**
 * comments: [{ author, body, createdMs }]. eventsMs: times of issue events not caused by github-actions[bot].
 * openPrUpdatedMs: latest update of an open PR that references the issue, or null.
 * Returns { action: 'none'|'notify'|'recover', idleMinutes }. 'notify' is returned once per stall episode: not again
 * until real activity happens and the issue goes idle for another threshold.
 */
export function decideStall({ labels = [], comments = [], eventsMs = [], openPrUpdatedMs = null, nowMs, thresholdMin = 45 }) {
  const real = comments.filter(isReal).map((c) => c.createdMs);
  const lastActivity = Math.max(-Infinity, ...real, ...eventsMs, ...(openPrUpdatedMs == null ? [] : [openPrUpdatedMs]));
  const none = { action: 'none', idleMinutes: 0 };
  if (lastActivity === -Infinity) return none; // nothing to measure from
  const idleMinutes = Math.floor((nowMs - lastActivity) / MIN);
  const lastOurs = Math.max(-Infinity, ...comments.filter(hasMarker).map((c) => c.createdMs));

  if (labels.includes(STALLED_LABEL) && lastOurs !== -Infinity && lastActivity > lastOurs) {
    return { action: 'recover', idleMinutes };
  }
  if (labels.includes('in review')) return none;
  const silent = silentSession(comments);
  // `in progress` issues are watched. A `needs-comment` or label-less `kiro` issue is watched only when the last
  // kiro-status comment says the session went silent; a question from Kiro keeps waiting for the owner.
  const watched = labels.includes('in progress')
    ? !labels.includes('needs-comment') || silent
    : silent && (labels.includes('needs-comment') || labels.includes('kiro'));
  if (!watched) return none;
  // Waiting for the owner's approval: nothing has stalled.
  if (labels.includes('needs-approval') && !labels.includes('approved')) return none;

  if ((nowMs - lastActivity) / MIN < thresholdMin) return { action: 'none', idleMinutes };
  const notified = comments.some((c) => (isNotify(c) || (c.body ?? '').includes(LEGACY_MARKERS[1])) && c.createdMs > lastActivity);
  if (notified) return { action: 'none', idleMinutes };
  return { action: 'notify', idleMinutes };
}

/** One comment per stall episode. It does not start with /kiro: Kiro ignores /kiro comments posted by bots. */
export function notifyComment(owner, idleMinutes, sessionLink = null) {
  const link = sessionLink ? `\n\nセッション / Session: ${sessionLink}` : '';
  return `${NOTIFY_MARKER}
<!-- stall-watch:idle-minutes=${idleMinutes} -->
**Kiroのセッションが止まっています / The Kiro session has stopped**

@${owner} ${idleMinutes} 分間動きがありません。\`/kiro\` とコメントして再開するか、オーケストレーターのエージェントに直接完了を依頼してください。ボットが投稿した \`/kiro\` はKiroに無視されるため、この通知は自動では再開しません。
@${owner} No activity for ${idleMinutes} minutes. Comment \`/kiro\` yourself to resume, or ask the orchestrator agent to finish it directly. Kiro ignores \`/kiro\` posted by bots, so this notice does not resume anything.${link}`;
}

/** Idle minutes recorded in a notification (or legacy escalation) comment, or null. */
export function notifiedIdleMinutes(body) {
  const m = /<!-- stall-watch:idle-minutes=(\d+) -->/.exec(body ?? '');
  return m ? Number(m[1]) : null;
}
