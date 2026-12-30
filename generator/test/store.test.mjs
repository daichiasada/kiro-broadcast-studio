import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeJob, createDataApiStore, createRdsDataExecutor, createS3JobStore, createJobStore } from '../src/store.mjs'
import { fakeS3, GetCmd, PutCmd, HeadCmd, JOB_ID } from './harness.mjs'
import { createFolktaleReader, createFolktaleWriter } from '../src/s3.mjs'

const s3store = () => {
  const s3 = fakeS3()
  const reader = createFolktaleReader({ client: s3, bucket: 'b', Command: GetCmd, HeadCommand: HeadCmd })
  const writer = createFolktaleWriter({ client: s3, bucket: 'b', Command: PutCmd })
  return { s3, store: createS3JobStore({ reader, writer }) }
}

test('makeJob validates and trims the error', () => {
  const j = makeJob({ jobId: JOB_ID, workId: '628', error: 'x'.repeat(500) })
  assert.equal(j.error.length, 300)
  assert.throws(() => makeJob({ jobId: 'nope', workId: '628' }))
  assert.throws(() => makeJob({ jobId: JOB_ID, workId: '../1' }))
  assert.throws(() => makeJob({ jobId: JOB_ID, workId: '628', stage: 'x' }))
  assert.throws(() => makeJob({ jobId: JOB_ID, workId: '628', state: 'x' }))
})

test('S3 job store round-trips job.json and ignores another job id', async () => {
  const { store, s3 } = s3store()
  await store.saveJob(makeJob({ jobId: JOB_ID, workId: '628', stage: 'translate', state: 'running' }))
  assert.deepEqual([...s3.objects.keys()], ['programs/folktales/628/job.json'])
  assert.equal((await store.loadJob('628', JOB_ID)).stage, 'translate')
  assert.equal(await store.loadJob('628', '99999999-2222-4333-8444-555555555555'), null)
})

test('Data API store sends parameterised SQL and never puts values into the SQL text', async () => {
  const calls = []
  const store = createDataApiStore({ execute: async (sql, params) => { calls.push({ sql, params }); return [] } })
  const evil = "x'); drop table public.folktale_works; --"
  await store.saveWork({ workId: '628', title: evil, author: 'a', authorDeathYear: 1943, copyrightField: 'not-listed', cardUrl: 'https://www.aozora.gr.jp/cards/000121/card628.html' })
  await store.saveChunks('628', [{ ord: 0, ja: evil, en: 'one' }, { ord: 1, ja: 'ふたつ', en: null }])
  await store.saveJob(makeJob({ jobId: JOB_ID, workId: '628', stage: 'render', state: 'running', partDone: 1, partTotal: 2 }))
  await store.publishWork('628')
  assert.equal(calls.length, 5)
  for (const c of calls) {
    assert.ok(!c.sql.includes('drop table') && !c.sql.includes('ふたつ') && !c.sql.includes('628\''), c.sql)
    for (const name of c.sql.match(/:[a-zA-Z]+/g) ?? []) if (!name.startsWith('::')) assert.ok(name.slice(1) in c.params, `${name} has a value`)
  }
  assert.equal(calls[0].params.title, evil)
  assert.match(calls[1].sql, /on conflict \(work_id, position\)/)
  assert.match(calls[4].sql, /status = 'published'/)
})

test('Data API store reads a job back', async () => {
  const store = createDataApiStore({ execute: async () => [{ jobId: JOB_ID, workId: '628', stage: 'speech', state: 'running', partDone: 0, partTotal: null, error: null }] })
  const j = await store.loadJob('628', JOB_ID)
  assert.equal(j.stage, 'speech')
  assert.deepEqual(j.warnings, [])
})

test('RDS Data executor maps parameters to typed fields and parses JSON rows', async () => {
  class Cmd { constructor(input) { this.input = input } }
  let seen
  const exec = createRdsDataExecutor({
    client: { send: async (c) => { seen = c.input; return { formattedRecords: '[{"a":1}]' } } }, Command: Cmd, resourceArn: 'arn:aws:rds:ap-northeast-1:123456789012:cluster:x', secretArn: 'arn:aws:secretsmanager:ap-northeast-1:123456789012:secret:x', database: 'db',
  })
  assert.deepEqual(await exec('select 1', { s: 'x', n: 3, z: null }), [{ a: 1 }])
  assert.deepEqual(seen.parameters, [{ name: 's', value: { stringValue: 'x' } }, { name: 'n', value: { longValue: 3 } }, { name: 'z', value: { isNull: true } }])
  assert.equal(seen.formatRecordsAs, 'JSON')
})

test('composite store falls back to job.json when the database fails, and records a warning', async () => {
  const { store: fallback, s3 } = s3store()
  const primary = { loadJob: async () => { throw new Error('db down') }, saveJob: async () => { throw new Error('db down') }, saveChunks: async () => { throw new Error('db down') } }
  const store = createJobStore({ primary, fallback })
  const saved = await store.saveJob(makeJob({ jobId: JOB_ID, workId: '628' }))
  assert.deepEqual(saved.warnings, ['db_unavailable'])
  assert.deepEqual(s3.json('programs/folktales/628/job.json').warnings, ['db_unavailable'])
  assert.equal((await store.loadJob('628', JOB_ID)).jobId, JOB_ID)
  assert.equal(await store.index('saveChunks', '628', []), false)
})

test('composite store without a database still works', async () => {
  const { store: fallback } = s3store()
  const store = createJobStore({ fallback })
  await store.saveJob(makeJob({ jobId: JOB_ID, workId: '628' }))
  assert.equal((await store.loadJob('628', JOB_ID)).workId, '628')
  assert.equal(await store.index('publishWork', '628'), false)
})
