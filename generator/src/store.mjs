// Job state lives only in job.json under programs/folktales/<workId>/ in S3 (createS3JobStore, injected reader and writer).
// The pipeline does not write to PostgreSQL: the folktale tables (migration 20261230120000) exist for the read side only,
// and a database write path is a follow-up (see .kiro/specs/folktale-programs/design.md).
// Nothing here logs or returns the text of the work.
import { assertWorkId, jobKey } from './keys.mjs'

export const STAGES = ['fetch', 'chunk', 'metadata', 'translate', 'speech', 'parts', 'render', 'manifest']
export const STATES = ['queued', 'running', 'succeeded', 'failed']
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_ERROR = 300

/** Normalises a job record. error holds a short code or message and never work text. */
export function makeJob({ jobId, workId, stage = 'fetch', state = 'queued', partDone = 0, partTotal = null, error = null, warnings = [] }) {
  if (!UUID_RE.test(jobId ?? '')) throw new Error('jobId must be a UUID')
  assertWorkId(workId)
  if (stage !== 'done' && !STAGES.includes(stage)) throw new Error('Unknown stage')
  if (!STATES.includes(state)) throw new Error('Unknown state')
  return {
    jobId, workId, stage, state, partDone, partTotal,
    error: error === null ? null : String(error).slice(0, MAX_ERROR),
    warnings: [...new Set(warnings)],
    updatedAt: new Date().toISOString(),
  }
}

export function createS3JobStore({ reader, writer }) {
  return {
    async loadJob(workId, jobId) {
      const j = await reader.getJson(jobKey(workId))
      return j && j.jobId === jobId ? j : null
    },
    async saveJob(job) {
      await writer.put(jobKey(job.workId), JSON.stringify(job))
    },
  }
}
