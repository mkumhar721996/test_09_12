export interface TripDay {
  id: string;
  label: string;
}

export interface Activity {
  id: string;
  tripId: string;
  name: string;
  day: string;
  time: string;
}

export interface Trip {
  id: string;
  name: string;
  days: TripDay[];
}

export interface TripWithActivities extends Trip {
  days: (TripDay & { activities: Activity[] })[];
}

export interface AddActivityInput {
  name: string;
  day: string;
  time: string;
}
