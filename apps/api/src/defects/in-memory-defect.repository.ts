import { Injectable } from '@nestjs/common';
import { Defect, DefectRepository } from './defect.types';

/** Not durable; used by tests. Rows are keyed by tenant like the PostgreSQL store. */
@Injectable()
export class InMemoryDefectRepository implements DefectRepository {
  private readonly defects = new Map<string, Defect>();

  constructor(defects: Defect[] = [], tenantId = 'tenant-a') {
    for (const defect of defects) this.defects.set(this.key(tenantId, defect.id), { ...defect });
  }

  private key(tenantId: string, id: string): string {
    return `${tenantId}:${id}`;
  }

  async findById(tenantId: string, id: string): Promise<Defect | null> {
    const defect = this.defects.get(this.key(tenantId, id));
    return defect ? { ...defect } : null;
  }

  async save(tenantId: string, defect: Defect, expectedVersion: number): Promise<boolean> {
    const key = this.key(tenantId, defect.id);
    // No await between the check and the write, so the compare-and-set is atomic.
    if (this.defects.get(key)?.version !== expectedVersion) return false;
    this.defects.set(key, { ...defect });
    return true;
  }
}
