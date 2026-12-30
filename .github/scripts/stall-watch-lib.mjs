// Pure rules for stall-watch: finds `in progress` Issues where nothing has happened for a while, resumes Kiro with
// a bounded number of /kiro comments, then escalates to the owner. No I/O here, so the rules are unit-tested.

export const STALLED_LABEL = 'stalled';
export const RESUME_MARKER = '<!-- stall-watch:resume -->';
export const ESCALATE_MARKER = '<!-- stall-watch:escalated -->';
export const ACTIONS_BOT = 'github-actions[bot]';

import { MARKER as ASKED_MARKER, STALL_MARKER as SILENT_MARKER } from './kiro-status-lib.mjs';

const MIN = 60000;

const positiveInt = (v, fallback, min) => {
  const n = Number.parseInt(String(v ?? '').trim(), 10);
  return Number.isInteger(n) && n >= min ? n : fallback;
};

/** thresholdMin (default 45, minimum 15) and maxRetries (default 2, minimum 0) from STALL_WATCH_* variables. */
export function stallConfig(env = {}) {
  return {
    thresholdMin: positiveInt(env.STALL_WATCH_MINUTES, 45, 15),
    maxRetries: positiveInt(env.STALL_WATCH_MAX_RETRIES, 2, 0),
  };
}

const hasMarker = (c) => (c.body ?? '').includes(RESUME_MARKER) || (c.body ?? '').includes(ESCALATE_MARKER);
/** Comments from this workflow never count as activity, even when posted with a personal token. */
const isReal = (c) => c.author !== ACTIONS_BOT && !hasMarker(c) && !(c.body ?? '').includes(SILENT_MARKER);

/**
 * True when the latest kiro-status comment is the silent-session marker (kiro-status:stalled), not a question from
 * Kiro (kiro:needs-comment). A silent session can be resumed; a real question waits for the owner.
 */
export function silentSession(comments = []) {
  const status = comments
    .filter((c) => (c.body ?? '').includes(SILENT_MARKER) || (c.body ?? '').includes(ASKED_MARKER))
    .sort((a, b) => a.createdMs - b.createdMs);
  const last = status[status.length - 1];
  return !!last && (last.body ?? '').includes(SILENT_MARKER) && !(last.body ?? '').includes(ASKED_MARKER);
}

/**
 * comments: [{ author, body, createdMs }]. eventsMs: times of issue events not caused by github-actions[bot].
 * openPrUpdatedMs: latest update of an open PR that references the issue, or null.
 * Returns { action: 'none'|'resume'|'escalate'|'recover', attempt, idleMinutes }.
 */
export function decideStall({ labels = [], comments = [], eventsMs = [], openPrUpdatedMs = null, nowMs, thresholdMin = 45, maxRetries = 2 }) {
  const real = comments.filter(isReal).map((c) => c.createdMs);
  const lastActivity = Math.max(-Infinity, ...real, ...eventsMs, ...(openPrUpdatedMs == null ? [] : [openPrUpdatedMs]));
  const none = { action: 'none', attempt: 0, idleMinutes: 0 };
  if (lastActivity === -Infinity) return none; // nothing to measure from
  const idleMinutes = Math.floor((nowMs - lastActivity) / MIN);
  const ours = comments.filter(hasMarker).map((c) => c.createdMs);
  const lastOurs = Math.max(-Infinity, ...ours);

  if (labels.includes(STALLED_LABEL) && lastOurs !== -Infinity && lastActivity > lastOurs) {
    return { action: 'recover', attempt: 0, idleMinutes };
  }
  if (labels.includes('in review')) return none;
  const silent = silentSession(comments);
  // `in progress` issues are watched. A `needs-comment` or label-less `kiro` issue is watched only when the last
  // kiro-status comment says the session went silent; a question from Kiro keeps waiting for the owner.
  const watched = labels.includes('in progress')
    ? !labels.includes('needs-comment') || silent
    : silent && (labels.includes('needs-comment') || labels.includes('kiro'));
  if (!watched) return none;
  // Waiting for the owner's approval: a /kiro comment could restart the agent past the gate.
  if (labels.includes('needs-approval') && !labels.includes('approved')) return none;

  const resumes = comments.filter((c) => (c.body ?? '').includes(RESUME_MARKER) && c.createdMs > lastActivity);
  const escalated = comments.some((c) => (c.body ?? '').includes(ESCALATE_MARKER) && c.createdMs > lastActivity);
  if (escalated) return { action: 'none', attempt: resumes.length, idleMinutes };
  const idleSince = Math.max(lastActivity, ...resumes.map((c) => c.createdMs));
  if ((nowMs - idleSince) / MIN < thresholdMin) return { action: 'none', attempt: resumes.length, idleMinutes };
  if (resumes.length < maxRetries) return { action: 'resume', attempt: resumes.length + 1, idleMinutes };
  return { action: 'escalate', attempt: resumes.length, idleMinutes };
}

/** The first line starts with /kiro so that the Kiro app can parse it. */
export function resumeComment(attempt, max, minutes) {
  return `/kiro 作業を続けてください。Please continue.

${RESUME_MARKER}
**自動再開 ${attempt}/${max} / Automatic resume ${attempt}/${max}**

${minutes} 分間動きがないため、Kiroに再開を依頼しました。
No activity for ${minutes} minutes, so Kiro is asked to resume.`;
}

export function escalateComment(owner, idleMinutes, attempts) {
  return `${ESCALATE_MARKER}
<!-- stall-watch:idle-minutes=${idleMinutes} -->
**Kiroが止まっています / Kiro seems stuck**

@${owner} ${idleMinutes} 分間動きがなく、自動再開を ${attempts} 回試しましたが再開しませんでした。\`/kiro\` とコメントするか、app.kiro.dev からセッションを再開してください。Actionsのトークンで投稿した \`/kiro\` コメントは、Kiroアプリに無視される可能性があります(未確認)。
@${owner} No activity for ${idleMinutes} minutes and ${attempts} automatic resume attempts did not restart Kiro. Please comment \`/kiro\` or restart the session from app.kiro.dev. A \`/kiro\` comment posted with the Actions token may be ignored by the Kiro app (unconfirmed).`;
}

/** Idle minutes recorded in an escalation comment, or null. */
export function escalatedIdleMinutes(body) {
  const m = /<!-- stall-watch:idle-minutes=(\d+) -->/.exec(body ?? '');
  return m ? Number(m[1]) : null;
}
