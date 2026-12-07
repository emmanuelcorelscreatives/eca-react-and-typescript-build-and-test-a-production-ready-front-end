import { lazy, Suspense } from 'react'

const BookingDetailPage = lazy(() => import('./BookingDetailPage'))

export default function LazyDetail() {
  return <Suspense fallback={<p role="status">Loading booking detail…</p>}>
    <BookingDetailPage />
  </Suspense>
}
