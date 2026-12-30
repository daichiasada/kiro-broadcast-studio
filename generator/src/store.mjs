// Job state and the text index. Three parts, all with injected I/O:
//  - createDataApiStore: PostgreSQL (migration 20261230120000) through an injected execute(sql, params) function.
//  - createS3JobStore: job.json under programs/folktales/<workId>/ (fallback and S3-visible state).
//  - createJobStore: uses both. S3 is the truth for resuming; a database failure never stops the pipeline, it adds a warning.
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

/** execute(sql, params) runs one statement with named parameters (:name) and returns an array of row objects. */
export function createDataApiStore({ execute }) {
  if (typeof execute !== 'function') throw new Error('execute is required')
  return {
    async loadJob(workId, jobId) {
      const rows = await execute(
        'select cast(id as text) as "jobId", aozora_id as "workId", stage, state, part_done as "partDone", part_total as "partTotal", error, updated_at as "updatedAt" from public.folktale_jobs where id = cast(:id as uuid) and aozora_id = :aid',
        { id: jobId, aid: workId },
      )
      return rows[0] ? { warnings: [], ...rows[0] } : null
    },
    async saveJob(job) {
      await execute(
        `insert into public.folktale_jobs (id, aozora_id, work_id, stage, state, part_done, part_total, error, updated_at, finished_at)
         values (cast(:id as uuid), :aid, (select id from public.folktale_works where aozora_id = :aid), :stage, :state, :done, :total, :error, now(),
                 case when cast(:state as text) in ('succeeded','failed') then now() end)
         on conflict (id) do update set work_id = coalesce(public.folktale_jobs.work_id, excluded.work_id), stage = excluded.stage, state = excluded.state,
           part_done = excluded.part_done, part_total = excluded.part_total, error = excluded.error, updated_at = now(), finished_at = excluded.finished_at`,
        { id: job.jobId, aid: job.workId, stage: job.stage, state: job.state, done: job.partDone, total: job.partTotal, error: job.error },
      )
    },
    /** Creates or updates the work row as a draft (never downgrades a published row). */
    async saveWork(w) {
      await execute(
        `insert into public.folktale_works (aozora_id, title, title_en, author, author_death_year, copyright_field, card_url, genre, summary)
         values (:aid, :title, :titleEn, :author, :death, :copyright, :card, :genre, :summary)
         on conflict (aozora_id) do update set title = excluded.title, title_en = coalesce(excluded.title_en, public.folktale_works.title_en),
           author = excluded.author, author_death_year = excluded.author_death_year, copyright_field = excluded.copyright_field, card_url = excluded.card_url,
           genre = coalesce(excluded.genre, public.folktale_works.genre), summary = coalesce(excluded.summary, public.folktale_works.summary), updated_at = now()`,
        {
          aid: w.workId, title: w.title, titleEn: w.titleEn ?? null, author: w.author, death: w.authorDeathYear,
          copyright: w.copyrightField, card: w.cardUrl, genre: w.genre ?? null, summary: w.summary ?? null,
        },
      )
    },
    /** rows: [{ ord, ja, en }]. Upserts by (work, position) so a re-run is harmless. */
    async saveChunks(workId, rows) {
      for (const r of rows) {
        await execute(
          `insert into public.folktale_chunks (work_id, position, ja_text, en_text)
           select id, :pos, :ja, :en from public.folktale_works where aozora_id = :aid
           on conflict (work_id, position) do update set ja_text = excluded.ja_text, en_text = excluded.en_text`,
          { aid: workId, pos: r.ord, ja: r.ja, en: r.en ?? null },
        )
      }
    },
    /** Makes the work readable for signed-in users. Called after the manifest is written. */
    async publishWork(workId) {
      await execute("update public.folktale_works set status = 'published', updated_at = now() where aozora_id = :aid", { aid: workId })
    },
  }
}

/**
 * Builds execute() on top of the RDS Data API. The client and ExecuteStatementCommand are injected.
 * UNVERIFIED: whether the Amplify PostgreSQL exposes the standard RDS Data API to a standalone Lambda. If it does not,
 * pass another execute(); the store above does not depend on this function.
 */
export function createRdsDataExecutor({ client, Command, resourceArn, secretArn, database }) {
  if (!client || !Command || !resourceArn || !secretArn || !database) throw new Error('client, Command, resourceArn, secretArn and database are required')
  const field = (v) => (v === null || v === undefined ? { isNull: true } : Number.isInteger(v) ? { longValue: v } : { stringValue: String(v) })
  return async (sql, params = {}) => {
    const res = await client.send(new Command({
      resourceArn, secretArn, database, sql, formatRecordsAs: 'JSON',
      parameters: Object.entries(params).map(([name, value]) => ({ name, value: field(value) })),
    }))
    return res.formattedRecords ? JSON.parse(res.formattedRecords) : []
  }
}

export function createJobStore({ primary, fallback }) {
  const warn = (job, code) => ({ ...job, warnings: [...new Set([...(job.warnings ?? []), code])] })
  return {
    async loadJob(workId, jobId) {
      let job = null
      if (primary) { try { job = await primary.loadJob(workId, jobId) } catch { job = null } }
      return job ?? (await fallback.loadJob(workId, jobId))
    },
    async saveJob(job) {
      let out = job
      if (primary) { try { await primary.saveJob(job) } catch { out = warn(job, 'db_unavailable') } }
      await fallback.saveJob(out)
      return out
    },
    /** Index writes are best effort: the files in S3 are the source of truth. Returns false when the database was not updated. */
    async index(method, ...args) {
      if (!primary) return false
      try { await primary[method](...args); return true } catch { return false }
    },
  }
}
