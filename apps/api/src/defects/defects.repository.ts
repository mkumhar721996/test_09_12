import { Defect } from './defect.types';

export abstract class DefectsRepository {
  abstract findById(id: string): Promise<Defect | undefined>;
  abstract save(defect: Defect): Promise<void>;
}
