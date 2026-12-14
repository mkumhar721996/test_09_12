import { Priority, Severity } from './defect.types';

export interface UpdateDefectInput {
  expectedVersion: number;
  title?: string;
  description?: string;
  component?: string;
  severity?: Severity | null;
  priority?: Priority | null;
}
