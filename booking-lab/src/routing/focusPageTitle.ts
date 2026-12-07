export function focusPageTitle() {
  const heading = document.getElementById('page-title')
  if (heading) {
    document.title = `${heading.textContent ?? 'Bookings'} | Booking dashboard`
    heading.focus()
  }
}
