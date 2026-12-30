import { useMemo } from 'react'
import { fetchMediaUrl, startJob } from '../folktaleReview'
import { sessionToken, useFolktaleReview } from '../useFolktaleReview'
import { FolktaleReviewView, type ReviewActions } from './FolktaleReview'

/** Lazy entry for `?view=folktale-review`. Loads data through the existing routes only. */
export default function FolktaleReviewPage({ workId }: { workId: string }) {
  const { state, refresh } = useFolktaleReview(workId)
  const actions = useMemo<ReviewActions>(() => ({
    getMedia: async (q) => {
      const token = await sessionToken()
      if (!token) throw new Error('no session')
      return fetchMediaUrl(token, workId, q)
    },
    onRefresh: refresh,
    onStart: async () => {
      const token = await sessionToken()
      const msg = token ? await startJob(token, workId) : 'Sign in first.'
      refresh()
      return msg
    },
  }), [workId, refresh])
  return <FolktaleReviewView state={state} workId={workId} actions={actions} />
}
