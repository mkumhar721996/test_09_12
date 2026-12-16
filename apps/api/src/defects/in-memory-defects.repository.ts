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

  async save(defect: Defect): Promise<void> {
    this.rows.set(defect.id, { ...defect });
  }
}
