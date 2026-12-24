export type ActivityKind = 'Flight' | 'Stay' | 'Sight' | 'Food' | 'Transport'

export interface Activity {
  id: string
  title: string
  time: string
  kind: ActivityKind
  cost: number
  done: boolean
}

export interface TripDay {
  label: string
  date: string
  activities: Activity[]
}

export interface Trip {
  id: string
  name: string
  dates: string
  travellers: string[]
  budget: number
  spent: number
  days: TripDay[]
}

export interface NewActivityInput {
  title: string
  dayIndex: number
  time: string
  kind: ActivityKind
}
