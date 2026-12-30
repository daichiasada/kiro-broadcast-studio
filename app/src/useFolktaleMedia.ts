import { useEffect, useState } from 'react'
import { backend } from './backend'

export type FolktaleMedia =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; videoUrl: string; captionsUrl: string }

async function signedUrl(token: string, workId: string, part: number, type: 'video' | 'captions') {
  const res = await fetch(`/api/folktales/${encodeURIComponent(workId)}/media?part=${part}&type=${type}`, {
    headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`media ${res.status}`)
  const body = (await res.json()) as { url?: unknown }
  if (typeof body.url !== 'string' || !body.url.startsWith('https://')) throw new Error('bad media answer')
  return body.url
}

/** Asks our server for short-lived URLs of one part. The server picks the keys from the manifest. */
export function useFolktaleMedia(workId: string, part: number): FolktaleMedia {
  const [state, setState] = useState<FolktaleMedia>({ status: 'loading' })
  useEffect(() => {
    let live = true
    setState({ status: 'loading' })
    void (async () => {
      try {
        const { data } = await backend().auth.getSession()
        const token = data?.session?.access_token
        if (!token) throw new Error('no session')
        const [videoUrl, captionsUrl] = await Promise.all([signedUrl(token, workId, part, 'video'), signedUrl(token, workId, part, 'captions')])
        if (live) setState({ status: 'ready', videoUrl, captionsUrl })
      } catch {
        if (live) setState({ status: 'error' })
      }
    })()
    return () => { live = false }
  }, [workId, part])
  return state
}
