export const ACTIVITY_KINDS = ['Flight', 'Stay', 'Sight', 'Food', 'Transport'] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export interface Activity {
  id: string;
  name: string;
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

export interface AddActivityInput {
  name: string;
  dayIndex: number;
  time: string;
  kind: ActivityKind;
}
