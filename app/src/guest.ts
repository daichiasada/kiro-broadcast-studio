import { backend } from './backend'

const KEY = 'kbs.guest'
type Creds = { email: string; password: string }

function randomHex(bytes: number) {
  const a = new Uint8Array(bytes)
  crypto.getRandomValues(a)
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('')
}

function load(): Creds | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    return null
  }
}

/** Signs in as a guest, creating a hidden account on first visit. No form, no password prompt. */
export async function ensureGuest(): Promise<void> {
  const auth = backend().auth
  const saved = load()
  if (saved) {
    const { error } = await auth.signIn.email(saved)
    if (!error) return
    localStorage.removeItem(KEY) // account is gone (e.g. cleaned up): start over
  }
  const creds: Creds = {
    email: `guest-${crypto.randomUUID()}@guest.example.com`,
    password: randomHex(24),
  }
  const { error } = await auth.signUp.email({ ...creds, name: 'Guest' })
  if (error) throw new Error(`Guest sign-up failed: ${error.message ?? error.code}`)
  localStorage.setItem(KEY, JSON.stringify(creds))
}

export function resetGuest() {
  localStorage.removeItem(KEY)
}
