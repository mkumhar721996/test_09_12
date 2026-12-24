import type { Activity, Trip } from './trip.types'

const a = (id: string, title: string, time: string, kind: Activity['kind'], cost = 0, done = false): Activity => ({
  id,
  title,
  time,
  kind,
  cost,
  done,
})

/** The design's example trip, as an API response would carry it. Test data only. */
export function sampleTrip(): Trip {
  return {
    id: 'TRIP-1',
    name: 'Lisbon and Porto',
    dates: '12–16 May',
    travellers: ['Amara Okafor', 'Tomás Ribeiro'],
    budget: 1850,
    spent: 1240,
    days: [
      {
        label: 'Day 1',
        date: 'Tue 12 May',
        activities: [
          a('TRIP-101', 'Land at Humberto Delgado airport', '09:40', 'Flight', 0, true),
          a('TRIP-102', 'Check in at Casa do Alfama', '12:00', 'Stay', 0, true),
          a('TRIP-103', 'Walk through Alfama to the Miradouro', '16:00', 'Sight'),
        ],
      },
      {
        label: 'Day 2',
        date: 'Wed 13 May',
        activities: [
          a('TRIP-104', 'Belém Tower and pastéis de Belém', '10:00', 'Sight', 22),
          a('TRIP-105', 'Dinner at Time Out Market', '20:00', 'Food', 48),
        ],
      },
      {
        label: 'Day 3',
        date: 'Thu 14 May',
        activities: [
          a('TRIP-106', 'Train to Porto from Santa Apolónia', '08:15', 'Transport', 31),
          a('TRIP-107', "Port tasting at Graham's", '15:30', 'Food', 35),
        ],
      },
      {
        label: 'Day 4',
        date: 'Fri 15 May',
        activities: [
          a('TRIP-108', 'Tram 28 through Graça and Estrela', '10:00', 'Transport'),
          a('TRIP-109', 'Fado dinner in Alfama', '20:30', 'Food'),
        ],
      },
    ],
  }
}
