// One pure redaction function shared by the server (before a trace leaves) and the client
// (before a row is stored or rendered). Pattern rules run everywhere; env values only on the server.
// The allowlist of fields is the main control, this is the backstop (R17.7).

const MASK = '[redacted]'
const MIN_ENV_VALUE = 6

// Order matters: longer, more specific shapes first.
const PATTERNS = [
  /\beyJ[\w-]{5,}\.[\w-]{5,}\.[\w-]{5,}/g, // JWT
  /\bBearer\s+[\w.~+/=-]{8,}/gi, // Bearer token
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, // email, including guest-<uuid>@guest.example.com
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g, // AWS access key id
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, // UUID, owner id
  /\b(?:\d{1,3}\.){3}\d{1,3}\b/g, // IPv4
]
const ARN_ACCOUNT = /(arn:[\w-]+:[\w-]*:[\w-]*:)\d{12}(?=:|\b)/g
const SECRET_40 = /(?<![A-Za-z0-9/+=])[A-Za-z0-9/+=]{40}(?![A-Za-z0-9/+=])/g

const looksSecret = (s) => /[a-z]/.test(s) && /[A-Z]/.test(s) && /\d/.test(s)

/**
 * Masks secrets and personal data in a text.
 * @param {unknown} text
 * @param {{ envValues?: string[] }} [opts] values to mask (server only). Short values are skipped.
 */
export function redact(text, { envValues = [] } = {}) {
  let out = String(text ?? '')
  for (const v of envValues) {
    if (typeof v === 'string' && v.length >= MIN_ENV_VALUE) out = out.split(v).join(MASK)
  }
  out = out.replace(ARN_ACCOUNT, `$1${MASK}`)
  for (const re of PATTERNS) out = out.replace(re, MASK)
  return out.replace(SECRET_40, (m) => (looksSecret(m) ? MASK : m))
}

/** Values of the environment to mask on the server: all except the model id, which is public by design. */
export function envValuesToMask(env) {
  return Object.entries(env ?? {})
    .filter(([k, v]) => k !== 'BEDROCK_MODEL_ID' && typeof v === 'string')
    .map(([, v]) => v)
}
