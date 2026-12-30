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

// Folktale tables (migration 20261230120000): no client role has a write policy or grant. A guest cannot insert, update or delete,
// and anon reads nothing. A guest reads only published works (none exist until the generator publishes one).
const work = { aozora_id: '628', title: 't', author: 'a', author_death_year: 1943, copyright_field: 'not-listed', card_url: 'https://www.aozora.gr.jp/cards/000121/card628.html' }
const writes = {
  'insert folktale_works': await a.from('folktale_works').insert(work),
  'insert folktale_chunks': await a.from('folktale_chunks').insert({ work_id: 1, position: 0, ja_text: 'x' }),
  'insert folktale_jobs': await a.from('folktale_jobs').insert({ aozora_id: '628' }),
}
// An update or delete that RLS filters to zero rows is not an error, so check that no row came back.
const changed = async (q) => { const r = await q.select(); return !r.error && (r.data?.length ?? 0) > 0 }
const ft = {
  guestWritesRejected: Object.values(writes).every((r) => !!r.error),
  guestUpdateChangedRows: await changed(a.from('folktale_works').update({ title: 'x' }).eq('aozora_id', '628')),
  guestDeleteChangedRows: await changed(a.from('folktale_chunks').delete().eq('position', 0)),
  guestJobUpdateChangedRows: await changed(a.from('folktale_jobs').update({ state: 'failed' }).eq('aozora_id', '628')),
  anonRows: 0,
}
for (const t of ['folktale_works', 'folktale_chunks', 'folktale_jobs']) ft.anonRows += (await anon.from(t).select('id')).data?.length ?? 0
console.log(ft)
if (!ft.guestWritesRejected || ft.guestUpdateChangedRows || ft.guestDeleteChangedRows || ft.guestJobUpdateChangedRows || ft.anonRows !== 0) process.exit(1)
console.log('RLS OK')
