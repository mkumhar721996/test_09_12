import { Injectable } from '@nestjs/common';
import { Defect, DefectRepository } from './defect.types';

/** Placeholder until the PostgreSQL implementation lands; not durable, no tenant scoping. */
@Injectable()
export class InMemoryDefectRepository implements DefectRepository {
  private readonly defects = new Map<string, Defect>();
  private issued = 0;

  constructor(defects: Defect[] = []) {
    for (const defect of defects) this.defects.set(defect.id, { ...defect });
  }

  async findById(id: string): Promise<Defect | null> {
    const defect = this.defects.get(id);
    return defect ? { ...defect } : null;
  }

  async create(defect: Defect): Promise<{ defect: Defect; created: boolean }> {
    // No await between the key check and the write, so the check is atomic.
    const existing = defect.requestKey ? this.findByKey(defect.requestKey) : undefined;
    if (existing) return { defect: { ...existing }, created: false };
    this.defects.set(defect.id, { ...defect });
    return { defect: { ...defect }, created: true };
  }

  async findByRequestKey(requestKey: string): Promise<Defect | null> {
    const defect = this.findByKey(requestKey);
    return defect ? { ...defect } : null;
  }

  async list(): Promise<Defect[]> {
    return [...this.defects.values()].reverse().map((d) => ({ ...d }));
  }

  async nextDisplayId(): Promise<string> {
    return `DEF-${1071 + this.issued++}`;
  }

  private findByKey(requestKey: string): Defect | undefined {
    return [...this.defects.values()].find((d) => d.requestKey === requestKey);
  }

  async save(defect: Defect, expectedVersion: number): Promise<boolean> {
    // No await between the check and the write, so the compare-and-set is atomic.
    if (this.defects.get(defect.id)?.version !== expectedVersion) return false;
    this.defects.set(defect.id, { ...defect });
    return true;
  }
}
