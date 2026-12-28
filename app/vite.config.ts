import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Playwright specs in e2e/ run with `npm run e2e`, not with Vitest.
  test: { exclude: [...configDefaults.exclude, 'e2e/**'] },
  server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
  // Expose the backend URL and publishable key (anon role only; RLS still applies).
  define: {
    'import.meta.env.AMPLIFY_BACKEND_URL': JSON.stringify(process.env.AMPLIFY_BACKEND_URL),
    'import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY': JSON.stringify(
      process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
    ),
  },
})
