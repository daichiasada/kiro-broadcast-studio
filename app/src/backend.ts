import { createClient } from '@aws-amplifygen3/backend-client-js'

let client: ReturnType<typeof createClient<any>> | undefined

export function backend() {
  if (!client) {
    client = createClient(
      import.meta.env.AMPLIFY_BACKEND_URL,
      import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
    )
  }
  return client
}

/** Query builders only run when awaited. Use this for fire-and-forget writes. */
export function fire(query: PromiseLike<{ error?: { message?: string } | null }>) {
  void query.then((r) => {
    if (r.error) console.warn('Background write failed:', r.error.message)
  })
}
