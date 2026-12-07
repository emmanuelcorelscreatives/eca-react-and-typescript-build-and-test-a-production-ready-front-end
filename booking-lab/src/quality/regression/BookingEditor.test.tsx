// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { BookingEditor } from './BookingEditor'

afterEach(cleanup)

test('accepts six guests', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn<(guestCount: number) => void>()
  render(<BookingEditor onSave={onSave} />)

  const guests = screen.getByRole('spinbutton', { name: 'Guests' })
  await user.clear(guests)
  await user.type(guests, '6')
  await user.click(screen.getByRole('button', { name: 'Save booking' }))

  expect(onSave).toHaveBeenCalledExactlyOnceWith(6)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('rejects seven guests and keeps the draft', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn<(guestCount: number) => void>()
  render(<BookingEditor onSave={onSave} />)

  const guests = screen.getByRole('spinbutton', { name: 'Guests' })
  await user.clear(guests)
  await user.type(guests, '7')
  await user.click(screen.getByRole('button', { name: 'Save booking' }))

  expect(screen.getByRole('alert')).toHaveTextContent('Enter 1 to 6 guests.')
  expect(guests).toHaveValue(7)
  expect(onSave).not.toHaveBeenCalled()
})

test('rejects zero guests', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn<(guestCount: number) => void>()
  render(<BookingEditor onSave={onSave} />)

  const guests = screen.getByRole('spinbutton', { name: 'Guests' })
  await user.clear(guests)
  await user.type(guests, '0')
  await user.click(screen.getByRole('button', { name: 'Save booking' }))

  expect(screen.getByRole('alert')).toHaveTextContent('Enter 1 to 6 guests.')
  expect(onSave).not.toHaveBeenCalled()
})
