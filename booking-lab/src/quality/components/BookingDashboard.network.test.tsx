import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import {
  delayedBookingsHandler,
  failedBookingsHandler,
} from '../test/mocks/bookingScenarios'
import { server } from '../test/mocks/server'
import { BookingDashboard } from './BookingDashboard'

describe('BookingDashboard network states', () => {
  test('keeps loading visible while bookings are delayed', async () => {
    server.use(delayedBookingsHandler)

    render(<BookingDashboard />)

    expect(screen.getByRole('status')).toHaveTextContent(/loading bookings/i)
    expect(
      screen.queryByRole('row', { name: /avery stone/i }),
    ).not.toBeInTheDocument()

    expect(
      await screen.findByRole(
        'row',
        { name: /avery stone/i },
        { timeout: 1500 },
      ),
    ).toBeInTheDocument()

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  test('shows an error when booking loading fails', async () => {
    server.use(failedBookingsHandler)

    render(<BookingDashboard />)

    expect(screen.getByRole('status')).toHaveTextContent(/loading bookings/i)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /unable to load bookings\. try again\./i,
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('row', { name: /avery stone/i }),
    ).not.toBeInTheDocument()
  })
})

test('rejects unhandled requests rather than contacting a service', async () => {
  await expect(fetch('http://localhost/api/unhandled-quality-check')).rejects.toThrow()
})
