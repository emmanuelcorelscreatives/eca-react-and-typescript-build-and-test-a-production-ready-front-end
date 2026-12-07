import { DashboardHeader } from './components/DashboardHeader'
import { BookingSummary } from './components/BookingSummary'
import { BookingTable } from './components/BookingTable'
import { sampleBookings } from './data/sampleBookings'
import './App.css'

function App() {
  return (
    <div className="dashboard">
      <DashboardHeader />
      <main className="dashboard-main">
        <BookingSummary count={sampleBookings.length} />
        <BookingTable bookings={sampleBookings} />
      </main>
    </div>
  )
}

export default App
