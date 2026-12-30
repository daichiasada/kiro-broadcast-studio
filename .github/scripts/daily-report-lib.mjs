// Pure formatting and reconciliation for the daily report issue (issue #34). No network.

export const REPORT_LABEL = 'daily-report';
export const POST_REPORT_LABEL = 'post-report';

export const reportTitle = (day) => `日次報告 / Daily report ${day}`;

/**
 * prs: [{ number, title, labels: string[], mergedByBot: boolean, check: string, e2e: string }]
 * (all merged on the given JST day). Returns counts and the mismatches.
 */
export function reconcile(prs) {
  const labelled = prs.filter((p) => p.labels.includes(POST_REPORT_LABEL));
  const byBot = prs.filter((p) => p.mergedByBot);
  const botWithoutLabel = byBot.filter((p) => !p.labels.includes(POST_REPORT_LABEL));
  const labelledByHuman = labelled.filter((p) => !p.mergedByBot);
  return {
    mergedTotal: prs.length,
    labelled: labelled.length,
    mergedByAutomerge: byBot.length,
    botWithoutLabel,
    labelledByHuman,
    ok: botWithoutLabel.length === 0 && labelledByHuman.length === 0,
  };
}

const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

/** stalled: optional [{ number, title, idleMinutes }], issues that stall-watch notified the owner about. */
export function formatReport(day, prs, repoName, stalled = []) {
  const r = reconcile(prs);
  const link = (n) => (repoName ? `[#${n}](https://github.com/${repoName}/pull/${n})` : `#${n}`);
  const rows = prs
    .filter((p) => p.labels.includes(POST_REPORT_LABEL))
    .sort((a, b) => a.number - b.number)
    .map((p) => `| ${link(p.number)} | ${cell(p.title)} | merged | ${p.check} | ${p.e2e} | ${p.labels.includes('confirmed') ? 'yes' : 'no'} |`);
  const lines = [
    `# ${reportTitle(day)}`,
    '',
    `対象日 (JST) / Day (JST): ${day}`,
    '',
    `事後報告でマージしたPR / PRs merged in post-report mode: **${r.labelled}**`,
    '',
    '| PR | タイトル / Title | 結果 / Result | CI check | e2e-preview | 確認済み / Confirmed |',
    '| --- | --- | --- | --- | --- | --- |',
    ...(rows.length > 0 ? rows : ['| - | (なし / none) | - | - | - | - |']),
    '',
    '## 突き合わせ / Reconciliation',
    `- 自動マージ(Actions)でマージされたPR / Merged by automerge: ${r.mergedByAutomerge}`,
    `- ラベル post-report 付きでマージされたPR / Merged with label post-report: ${r.labelled}`,
    `- 本日マージされたPR合計 / All PRs merged that day: ${r.mergedTotal}`,
  ];
  if (r.ok) {
    lines.push('- 結果 / Result: 一致 / consistent');
  } else {
    lines.push('- 結果 / Result: **不一致 / MISMATCH**');
    for (const p of r.botWithoutLabel) lines.push(`  - ${link(p.number)}: 自動マージだがラベルなし / merged by automerge but no post-report label`);
    for (const p of r.labelledByHuman) lines.push(`  - ${link(p.number)}: ラベルありだが自動マージではない / labelled post-report but not merged by automerge`);
  }
  if (stalled.length > 0) {
    const issueLink = (n) => (repoName ? `[#${n}](https://github.com/${repoName}/issues/${n})` : `#${n}`);
    lines.push('', '## 止まっているIssue / Stalled issues');
    for (const s of [...stalled].sort((a, b) => a.number - b.number)) {
      lines.push(`- ${issueLink(s.number)} ${cell(s.title)}: ${s.idleMinutes} 分動きなし、オーナーの対応待ち / idle ${s.idleMinutes} min, waiting for the owner`);
    }
  }
  lines.push('', '未確認のPRを見るには、`post-report` 付きで `confirmed` なしのマージ済みPRを検索してください。', 'To review, search merged PRs with `post-report` and without `confirmed`.');
  return lines.join('\n');
}
