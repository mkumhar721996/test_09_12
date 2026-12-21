export const ACTIVITY_KINDS = ['Sight', 'Food', 'Transport', 'Stay', 'Flight'] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export interface Activity {
  id: string;
  dayIndex: number;
  time: string;
  title: string;
  kind: ActivityKind;
  costEur: number;
  done: boolean;
}

export interface NewActivity {
  dayIndex: number;
  title: string;
  time: string;
  kind: ActivityKind;
}

export interface TripDay {
  index: number;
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
  days: TripDay[];
}
