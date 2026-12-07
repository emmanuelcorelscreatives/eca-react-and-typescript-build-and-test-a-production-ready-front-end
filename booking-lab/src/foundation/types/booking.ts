export interface Booking {
  id: string
  guestName: string
  propertyName: string
  checkIn: string
  checkOut: string
  status: 'pending' | 'confirmed' | 'cancelled'
}
