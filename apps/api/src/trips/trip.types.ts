export const ACTIVITY_KINDS = ['Flight', 'Stay', 'Sight', 'Food', 'Transport'] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export interface Activity {
  id: string;
  title: string;
  time: string;
  kind: ActivityKind;
  cost: number;
  done: boolean;
}

export interface TripDay {
  label: string;
  date: string;
  activities: Activity[];
}

export interface Trip {
  id: string;
  name: string;
  dates: string;
  travellers: string[];
  budget: number;
  spent: number;
  days: TripDay[];
}

export type NewActivityInput = { title: string; dayIndex: number; time: string; kind: ActivityKind };
export type NewTripInput = Omit<Trip, 'id'>;

export interface TripRepository {
  create(trip: Trip): Promise<Trip>;
  findById(id: string): Promise<Trip | null>;
  addActivity(tripId: string, dayIndex: number, activity: Activity): Promise<Activity | null>;
}
