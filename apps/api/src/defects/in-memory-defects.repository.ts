import { Injectable } from '@nestjs/common';
import { Defect } from './defect.types';
import { DefectsRepository } from './defects.repository';

/** Placeholder until the PostgreSQL implementation lands; not durable, no tenant scoping. */
@Injectable()
export class InMemoryDefectsRepository extends DefectsRepository {
  private readonly rows = new Map<string, Defect>();

  constructor(seed: Defect[] = []) {
    super();
    seed.forEach((d) => this.rows.set(d.id, { ...d }));
  }

  async findById(id: string): Promise<Defect | undefined> {
    const row = this.rows.get(id);
    return row && { ...row };
  }

  async save(defect: Defect, expectedVersion: number): Promise<boolean> {
    // No await between the check and the write, so the compare-and-set is atomic.
    if (this.rows.get(defect.id)?.version !== expectedVersion) return false;
    this.rows.set(defect.id, { ...defect });
    return true;
  }
}
