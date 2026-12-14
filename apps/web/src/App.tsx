import TripPage from './trips/TripPage'

// The itinerary shown until real navigation exists.
const TRIP_ID = 'lisbon-porto'

export default function App() {
  return (
    <main className="container">
      <TripPage tripId={TRIP_ID} />
    </main>
  )
}
