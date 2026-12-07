export type BookingSummary = {
  id: string
  guestName: string
  status: 'pending' | 'confirmed' | 'cancelled'
}
