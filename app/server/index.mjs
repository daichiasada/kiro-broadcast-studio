import { serve } from '@hono/node-server'
import { createApp } from './app.mjs'

serve({
  fetch: createApp().fetch,
  port: Number(process.env.PORT ?? 8787),
  hostname: process.env.HOST ?? '127.0.0.1',
})
