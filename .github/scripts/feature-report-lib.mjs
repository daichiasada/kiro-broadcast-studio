// Pure logic for the per-feature report posted on the linked Issue when a PR is merged. No I/O here.
import { parseSections, linkedIssueNumbers } from './automerge-lib.mjs';

// Reporting went live at this time; older merges are never reported.
export const DEFAULT_REPORT_SINCE = '2026-12-29T11:00:00Z';

// Earliest merge time (ms) that may be reported: the later of the lookback window and the fixed cutoff.
export function reportSinceMs({ now = Date.now(), lookbackHours, reportSince } = {}) {
  const hours = Number(lookbackHours);
  const window = now - (Number.isFinite(hours) && hours > 0 ? hours : 48) * 3600_000;
  const cut = Date.parse(reportSince || DEFAULT_REPORT_SINCE);
  return Math.max(window, Number.isFinite(cut) ? cut : Date.parse(DEFAULT_REPORT_SINCE));
}

export const reportMarker = (prNumber) => `<!-- feature-report:pr-${prNumber} -->`;

const MAX_CHANGE = 800;
const MAX_SCREENSHOTS = 3;

/** Text of the "変更内容 / Change" section of a PR body, without HTML comments, at most 800 characters. */
export function extractChange(body) {
  const section = parseSections(body).find((s) => /^(変更内容|change)/i.test(s.heading));
  const text = (section?.content ?? '').trim();
  return text.length > MAX_CHANGE ? `${text.slice(0, MAX_CHANGE).trimEnd()}...` : text;
}

const allowedImageHost = (host) => host === 'github.com' || host.endsWith('.githubusercontent.com');

/** Up to 3 https image URLs from the Screenshots section, only from GitHub-owned hosts. */
export function extractScreenshots(body) {
  const section = parseSections(body).find((s) => /^(スクリーンショット|screenshots?)/i.test(s.heading));
  if (!section) return [];
  const candidates = [
    ...[...section.content.matchAll(/!\[[^\]]*\]\(\s*([^)\s]+)[^)]*\)/g)].map((m) => m[1]),
    ...[...section.content.matchAll(/<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]),
  ];
  const urls = [];
  for (const c of candidates) {
    let u;
    try { u = new URL(c); } catch { continue; }
    if (u.protocol !== 'https:' || u.username || u.password || !allowedImageHost(u.hostname)) continue;
    const href = u.href.replace(/[()]/g, encodeURIComponent);
    if (!urls.includes(href)) urls.push(href);
    if (urls.length === MAX_SCREENSHOTS) break;
  }
  return urls;
}

/** Inserts a zero-width space after every @ so that no user or team is notified. */
export const neutralizeMentions = (text) => String(text ?? '').replace(/@/g, '@\u200b');

/**
 * Issues a merged PR belongs to: [{ number, kind }]. kind is 'feature' for a closing keyword or a
 * factory/<n>-slug branch, 'spec' for a `Refs #n` only.
 */
export function linkedIssues({ body = '', headRef = '' } = {}) {
  const text = String(body ?? '').replace(/<!--[\s\S]*?-->/g, ''); // the PR template mentions "Closes #123" in a comment
  const closing = linkedIssueNumbers({ body: text, headRef });
  const result = closing.map((number) => ({ number, kind: 'feature' }));
  for (const m of text.matchAll(/\brefs?\s*:?\s+(?:[\w.-]+\/[\w.-]+)?#(\d+)/gi)) {
    const number = Number(m[1]);
    if (!closing.includes(number) && !result.some((r) => r.number === number)) result.push({ number, kind: 'spec' });
  }
  return result;
}

/** Bilingual (Japanese first) report comment. pr: { number, title, html_url, body }. */
export function buildReport({ pr, kind }) {
  const spec = kind === 'spec';
  const change = neutralizeMentions(extractChange(pr.body)) || '(記載なし / not written)';
  const shots = extractScreenshots(pr.body);
  const shotText = shots.length > 0
    ? shots.map((u) => `![screenshot](${u})`).join('\n\n')
    : '(スクリーンショットなし / no screenshot)';
  const title = neutralizeMentions(pr.title).replace(/\r?\n/g, ' ');
  return `${reportMarker(pr.number)}
${spec ? '## 仕様PRがマージされました / Spec PR merged' : '## 機能を追加しました / Feature merged'}

PR: [#${pr.number} ${title}](${pr.html_url})

### 変更内容 / Change
${change}

### スクリーンショット / Screenshots
${shotText}

${spec ? 'この仕様PRはIssueを閉じません。実装PRが続きます。\nThis spec PR does not close the Issue. The implementation PR follows.\n\n' : ''}\`main\` へのマージ後に本番へデプロイされます。
Production deploy follows the merge to \`main\`.`;
}
