import type { Booking } from '../types/booking'

export const sampleBookings: Booking[] = [
  {
    id: 'BK-101',
    guestName: 'Avery Chen',
    propertyName: 'Harbor House',
    checkIn: '2027-01-12',
    checkOut: '2027-01-15',
    status: 'confirmed',
  },
  {
    id: 'BK-102',
    guestName: 'Jordan Rivera',
    propertyName: 'Maple Loft',
    checkIn: '2027-01-18',
    checkOut: '2027-01-21',
    status: 'pending',
  },
  {
    id: 'BK-103',
    guestName: 'Sam Taylor',
    propertyName: 'Harbor House',
    checkIn: '2027-02-03',
    checkOut: '2027-02-06',
    status: 'cancelled',
  },
]
