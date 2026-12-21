import { Injectable } from '@nestjs/common';
import { Defect, DefectRepository } from './defect.types';

/** Placeholder until the PostgreSQL implementation lands; not durable, no tenant scoping. */
@Injectable()
export class InMemoryDefectRepository implements DefectRepository {
  private readonly defects = new Map<string, Defect>();
  private lastNumber = 1070;

  constructor(defects: Defect[] = []) {
    for (const defect of defects) this.defects.set(defect.id, { ...defect });
  }

  async findById(id: string): Promise<Defect | null> {
    const defect = this.defects.get(id);
    return defect ? { ...defect } : null;
  }

  private byRequestKey(requestKey: string): Defect | null {
    for (const defect of this.defects.values()) {
      if (defect.requestKey === requestKey) return { ...defect };
    }
    return null;
  }

  async findByRequestKey(requestKey: string): Promise<Defect | null> {
    return this.byRequestKey(requestKey);
  }

  async create(defect: Defect): Promise<{ defect: Defect; created: boolean }> {
    // No await between the key check and the write, so the check is atomic.
    const existing = defect.requestKey ? this.byRequestKey(defect.requestKey) : null;
    if (existing) return { defect: existing, created: false };
    this.defects.set(defect.id, { ...defect });
    return { defect: { ...defect }, created: true };
  }

  async list(): Promise<Defect[]> {
    return [...this.defects.values()].reverse().map((d) => ({ ...d }));
  }

  async nextDisplayId(): Promise<string> {
    this.lastNumber += 1;
    return `DEF-${this.lastNumber}`;
  }

  async save(defect: Defect, expectedVersion: number): Promise<boolean> {
    // No await between the check and the write, so the compare-and-set is atomic.
    if (this.defects.get(defect.id)?.version !== expectedVersion) return false;
    this.defects.set(defect.id, { ...defect });
    return true;
  }
}
