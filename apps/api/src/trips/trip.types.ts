/** `date` is ISO yyyy-mm-dd, `time` is HH:mm. */
export interface Activity {
  id: string;
  date: string;
  time: string;
  name: string;
}

export interface Trip {
  id: string;
  tenantId: string;
  ownerId: string;
  destination: string;
  startDate: string;
  endDate: string;
  activities: Activity[];
}

/** One calendar day of a trip; activities are sorted by time. */
export interface ItineraryDay {
  dayNumber: number;
  date: string;
  activities: Activity[];
}

export interface TripSummary {
  id: string;
  destination: string;
  startDate: string;
  endDate: string;
  dayCount: number;
}

export interface TripDetail extends TripSummary {
  days: ItineraryDay[];
}
