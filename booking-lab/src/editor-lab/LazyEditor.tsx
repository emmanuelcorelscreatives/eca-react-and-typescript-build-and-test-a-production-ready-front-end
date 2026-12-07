import { lazy, Suspense } from 'react'
import type { EditorProps } from './BookingEditPage'

const BookingEditPage = lazy(() => import('./BookingEditPage'))

export default function LazyEditor(props: EditorProps) {
  return <Suspense fallback={<p role="status">Loading booking editor…</p>}>
    <BookingEditPage {...props} />
  </Suspense>
}
