import { Injectable } from '@nestjs/common';
import { Defect } from './defect.types';
import { DefectsRepository } from './defects.repository';

// Placeholder until the PostgreSQL implementation (tenant id, row-level security) replaces it.
@Injectable()
export class InMemoryDefectsRepository extends DefectsRepository {
  private readonly defects = new Map<string, Defect>();

  async findById(id: string): Promise<Defect | undefined> {
    const found = this.defects.get(id);
    return found && { ...found };
  }

  async save(defect: Defect): Promise<void> {
    this.defects.set(defect.id, { ...defect });
  }
}
