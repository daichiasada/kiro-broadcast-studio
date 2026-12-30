// Pure decisions for the approval policy (no I/O). See .kiro/steering/factory-autonomy.md.
// Kiro starts on any `kiro` issue without `approved`, except when the issue matches one of the 5 conditions.
// Matching is a keyword heuristic: false positives are cleared by the owner adding `approved`.
export const NEEDS_LABEL = 'needs-approval';
export const APPROVED_LABEL = 'approved';
export const APPROVAL_MARKER = '<!-- approval-gate:required -->';

export const APPROVAL_CATEGORIES = [
  {
    id: 'aws-resource',
    label: { ja: '新しいAWSリソースの作成', en: 'Creating new AWS resources' },
    patterns: [
      /\b(create|creating|provision\w*|add|adding|new|set ?up|spin ?up)\b[^.\n]{0,40}\b(aws (resource|service)s?|s3 bucket|dynamodb|lambda|cloudfront|iam role|cloudformation|cdk (stack|construct)|amplify (gen ?3 )?backend|polly|transcribe|bedrock)\b/i,
      /AWS\s*リソース|AWS\s*サービス(を)?(新規|追加)|バケット(を)?(作成|新規)|新規リソース|リソース(を)?(新規)?(作成|追加)/,
    ],
  },
  {
    id: 'cost',
    label: { ja: '費用・課金が発生する変更', en: 'Changes that incur cost or billing' },
    patterns: [
      /\b(costs?|billing|billed|paid|pricing|provisioned capacity|upgrad\w+ (the |our )?plan)\b/i,
      /課金|有料|費用|料金|コスト/,
    ],
  },
  {
    id: 'deletion',
    label: { ja: 'データやリソースの削除', en: 'Deleting data or resources' },
    patterns: [
      /\b(delete|deleting|drop|dropping|destroy|destroying|purge|purging|wipe|wiping|remove|removing)\b[^.\n]{0,30}\b(data|table|database|db|bucket|resources?|apps?|stack|records?|rows?|users?)\b/i,
      /(データ|テーブル|バケット|リソース|アプリ|スタック|レコード)[^。\n]{0,10}(削除|破棄|消去)|(削除|破棄|消去)[^。\n]{0,6}(データ|テーブル|バケット|リソース|アプリ|スタック|レコード)/,
    ],
  },
  {
    id: 'production-data',
    label: { ja: '本番データの変更', en: 'Changing production data' },
    patterns: [
      /\bprod(uction)?\b[^.\n]{0,20}\b(data|database|db|table)s?\b/i,
      /\bmigrat\w*\b[^.\n]{0,30}\bprod(uction)?\b/i,
      /\b(update|delete)\b[^.\n]{0,20}\bprod(uction)?\b/i,
      /\bbackfill/i,
      /本番(データ|DB|環境のデータ)|バックフィル|本番[^。\n]{0,6}(マイグレーション|更新)/,
    ],
  },
  {
    id: 'auth',
    label: { ja: '認証・認可の変更', en: 'Authentication or authorization changes' },
    patterns: [
      /\b(authentication|authorization|authn|authz|log ?in|sign[- ]?in|cognito|oauth|iam (policy|policies|permissions?|role)|api keys?|client secret|secret (key|manager|value)|(access|auth|id|refresh|bearer|api) tokens?|permissions?|credentials?)\b/i,
      /認証|認可|権限|ログイン|アクセストークン|APIキー|シークレット/,
    ],
  },
];

/**
 * Removes lines that state no approval condition applies, fenced code blocks, HTML comments (including our own markers) and unticked checkbox lines before matching.
 * Issue forms render every option as `- [ ] label`, so the template's own boilerplate must not match; a ticked
 * `- [x]` line stays and counts as an explicit signal.
 */
export function stripNoise(text) {
  return String(text ?? '')
    .replace(/^[^\n]*(?:承認条件(?:には|に)?該当しません|No approval conditions? applies?)[^\n]*$/gim, ' ')
    .replace(/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+\[[ \t]\][^\n]*$/gm, ' ')
    .replace(/```[\s\S]*?(```|$)/g, ' ')
    .replace(/~~~[\s\S]*?(~~~|$)/g, ' ')
    .replace(/<!--[\s\S]*?(-->|$)/g, ' ');
}

/** Returns the ids of the approval categories the text matches. */
export function matchApproval(text) {
  const t = stripNoise(text);
  return APPROVAL_CATEGORIES.filter((c) => c.patterns.some((p) => p.test(t))).map((c) => c.id);
}

/**
 * action: 'require' when `approved` is absent and a condition matches (unless the label and the marker comment
 * already exist: pass hasMarker), 'clear' when `approved` and `needs-approval` are both present, else 'none'.
 */
export function decideApproval({ labels = [], title = '', body = '', hasMarker = false }) {
  const approved = labels.includes(APPROVED_LABEL);
  const needs = labels.includes(NEEDS_LABEL);
  if (approved) return { action: needs ? 'clear' : 'none', categories: [] };
  const categories = matchApproval(`${title}\n${body}`);
  if (categories.length === 0) return { action: 'none', categories };
  if (needs && hasMarker) return { action: 'none', categories };
  return { action: 'require', categories };
}

/** Bilingual comment (Japanese first) with the hidden marker. */
export function approvalComment(categories) {
  const cats = APPROVAL_CATEGORIES.filter((c) => categories.includes(c.id));
  const ja = cats.map((c) => `- ${c.label.ja}`).join('\n');
  const en = cats.map((c) => `- ${c.label.en}`).join('\n');
  return [
    APPROVAL_MARKER,
    '## 承認が必要です / Owner approval required',
    '',
    'このIssueは次の承認条件に該当する可能性があります。オーナーが `approved` ラベルを付けると着手します。見た目やUIの変更、文言、テスト、リファクタリング、ドキュメントは承認不要です。誤検知の場合も `approved` を付けてください。',
    ja,
    '',
    'This issue may match the approval conditions below. Work proceeds once the owner adds the `approved` label. Visual or UI changes, copy, tests, refactors and docs need no approval. If this is a false positive, add `approved` as well.',
    en,
  ].join('\n');
}
