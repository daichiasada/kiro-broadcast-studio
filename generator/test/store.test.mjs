import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeJob, createS3JobStore } from '../src/store.mjs'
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
