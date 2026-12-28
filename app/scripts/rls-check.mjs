// Verifies guest isolation: owner sees own rows, other guest and anon see none.
import { createClient } from '@aws-amplifygen3/backend-client-js'

const url = process.env.AMPLIFY_BACKEND_URL
const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
if (!url || !key) throw new Error('Set AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY')

async function guest() {
  const c = createClient(url, key)
  const email = `guest-${crypto.randomUUID()}@guest.example.com`
  const { error } = await c.auth.signUp.email({ email, password: crypto.randomUUID(), name: 'Guest' })
  if (error) throw new Error(`sign-up failed: ${JSON.stringify(error)}`)
  return c
}

const a = await guest()
const b = await guest()
const anon = createClient(url, key)

const ins = await a.from('kiros').insert({ slug: 'producer', room: 'programming' }).select().single()
if (ins.error) throw new Error(`insert failed: ${JSON.stringify(ins.error)}`)

const count = async (c) => (await c.from('kiros').select('id')).data?.length ?? 0
const res = { own: await count(a), other: await count(b), anon: await count(anon) }
console.log(res)
const spoof = await b.from('kiros').insert({ slug: 'x', room: 'y', owner_id: 'someone-else' })
console.log('spoofed owner_id insert rejected:', !!spoof.error)
if (res.own !== 1 || res.other !== 0 || res.anon !== 0 || !spoof.error) process.exit(1)
console.log('RLS OK')
