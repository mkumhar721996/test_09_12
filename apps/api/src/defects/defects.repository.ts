import { Defect } from './defect.types';

export abstract class DefectsRepository {
  abstract findById(id: string): Promise<Defect | undefined>;
  /** Compare-and-set: writes only if the stored version equals expectedVersion; false when it does not. */
  abstract save(defect: Defect, expectedVersion: number): Promise<boolean>;
}
