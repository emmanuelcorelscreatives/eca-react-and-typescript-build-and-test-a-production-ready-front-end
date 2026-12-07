import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { BookingList } from './BookingList'
import type { BookingSummary } from '../types/booking'

const bookings = [
  {
    id: 'BK-1042',
    guestName: 'Avery Chen',
    status: 'confirmed',
  },
  {
    id: 'BK-1043',
    guestName: 'Jordan Kim',
    status: 'pending',
  },
  {
    id: 'BK-1044',
    guestName: 'Sam Rivera',
    status: 'cancelled',
  },
] satisfies BookingSummary[]

describe('BookingList', () => {
  it('filters the visible bookings by status', async () => {
    const user = userEvent.setup()
    render(<BookingList bookings={bookings} />)

    const statusFilter = screen.getByRole('combobox', {
      name: 'Status',
    })

    expect(statusFilter).toHaveDisplayValue('All statuses')
    expect(screen.getByRole('status')).toHaveTextContent(
      'Showing 3 of 3 bookings',
    )

    await user.selectOptions(
      statusFilter,
      screen.getByRole('option', { name: 'Confirmed' }),
    )

    expect(statusFilter).toHaveDisplayValue('Confirmed')
    expect(screen.getByRole('status')).toHaveTextContent(
      'Showing 1 of 3 bookings',
    )

    const visibleBookings = within(
      screen.getByRole('list', { name: 'Bookings' }),
    )

    expect(
      visibleBookings.getByRole('heading', { name: 'Avery Chen' }),
    ).toBeInTheDocument()
    expect(
      visibleBookings.queryByRole('heading', { name: 'Jordan Kim' }),
    ).not.toBeInTheDocument()
    expect(
      visibleBookings.queryByRole('heading', { name: 'Sam Rivera' }),
    ).not.toBeInTheDocument()
  })
})
