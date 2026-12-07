import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'

export function mount(content: ReactNode) {
  const root = document.getElementById('root')
  if (!root) throw new Error('Missing app mount point')
  createRoot(root).render(<StrictMode>{content}</StrictMode>)
}
