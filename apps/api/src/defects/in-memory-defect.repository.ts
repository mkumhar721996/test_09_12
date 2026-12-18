import { Injectable } from '@nestjs/common';
import { Defect, DefectRepository } from './defect.types';

/** Placeholder until the PostgreSQL implementation lands; not durable, no tenant scoping. */
@Injectable()
export class InMemoryDefectRepository implements DefectRepository {
  private readonly defects = new Map<string, Defect>();

  constructor(defects: Defect[] = []) {
    for (const defect of defects) this.defects.set(defect.id, { ...defect });
  }

  async findById(id: string): Promise<Defect | null> {
    const defect = this.defects.get(id);
    return defect ? { ...defect } : null;
  }

  async save(defect: Defect, expectedVersion: number): Promise<boolean> {
    // No await between the check and the write, so the compare-and-set is atomic.
    if (this.defects.get(defect.id)?.version !== expectedVersion) return false;
    this.defects.set(defect.id, { ...defect });
    return true;
  }
}
