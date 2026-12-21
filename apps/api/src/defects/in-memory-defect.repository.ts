import { Injectable } from '@nestjs/common';
import { haystackOf, matchesHaystack, parseSearchTerm } from './defect-search';
import { Defect,DefectListQuery, DefectRepository } from './defect.types';

/** Placeholder until the PostgreSQL implementation lands; not durable, no tenant scoping. */
@Injectable()
export class InMemoryDefectRepository implements DefectRepository {
  private readonly defects = new Map<string, Defect>();

  /** Lower-cased searchable text per defect, computed on write so a search is a plain `includes` scan. */
  private readonly haystacks = new Map<string, string>();

  constructor(defects: Defect[] = []) {
    for (const defect of defects) this.store(defect);
  }

  private store(defect: Defect): void {
    this.defects.set(defect.id, { ...defect });
    this.haystacks.set(defect.id, haystackOf(defect));
  }

  async findById(id: string): Promise<Defect | null> {
    const defect = this.defects.get(id);
    return defect ? { ...defect } : null;
  }

  async list(query: DefectListQuery): Promise<Defect[]> {
    const words = parseSearchTerm(query.q);
    const found: Defect[] = [];
    for (const [id, defect] of this.defects) {
      if (query.status !== undefined && defect.status !== query.status) continue;
      if (words.length > 0 && !matchesHaystack(this.haystacks.get(id) ?? '', words)) continue;
      found.push({ ...defect });
    }
    return found;
  }

  async save(defect: Defect, expectedVersion: number): Promise<boolean> {
    // No await between the check and the write, so the compare-and-set is atomic.
    if (this.defects.get(defect.id)?.version !== expectedVersion) return false;
    this.store(defect);
    return true;
  }
}
