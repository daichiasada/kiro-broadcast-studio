import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { isReviewView, workFromSearch } from './folktaleReview'

// The owner review page is a separate lazy chunk, so the normal app bundle does not carry it.
const FolktaleReviewPage = lazy(() => import('./components/FolktaleReviewPage'))
const review = isReviewView(window.location.search)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {review ? (
      <Suspense fallback={<p role="status">Loading.</p>}>
        <FolktaleReviewPage workId={workFromSearch(window.location.search)} />
      </Suspense>
    ) : <App />}
  </StrictMode>,
)
