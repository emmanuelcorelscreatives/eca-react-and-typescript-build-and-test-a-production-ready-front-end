import { useEffect, useRef } from 'react'
import { ApiError, statusValue, type Account, type Filter, type Status } from '../server-state/api'

export const statuses: Status[] = ['pending', 'confirmed', 'cancelled']
export const readFilter = (value: string | null): Filter => statusValue(value) ? value : 'all'
export type Persona = { account: Account; scope: string }
export const bookingKeys = (scope: string) => ['routed-bookings', scope] as const
export const detailKey = (scope: string, id: string) => [...bookingKeys(scope), 'detail', id] as const
export const sessionKey = ['routed-session'] as const
export const isStatus = (error: unknown, status: number) => error instanceof ApiError && error.status === status

export function Heading({ children, focusKey }: { children: string; focusKey?: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    document.title = `${children} | Booking route lab`
    ref.current?.focus()
  }, [children, focusKey])
  return <h1 ref={ref} tabIndex={-1}>{children}</h1>
}
