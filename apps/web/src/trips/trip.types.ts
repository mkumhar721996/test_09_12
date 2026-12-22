export interface Activity {
  id: string
  date: string
  time: string
  name: string
}

export interface ItineraryDay {
  dayNumber: number
  date: string
  activities: Activity[]
}

export interface TripSummary {
  id: string
  destination: string
  startDate: string
  endDate: string
  dayCount: number
}

export interface TripDetail extends TripSummary {
  days: ItineraryDay[]
}
