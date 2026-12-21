import { Injectable } from '@nestjs/common';
import {
  Defect,
  DefectListQuery,
  DefectPage,
  DefectRepository,
  FILTER_FIELDS,
  PRIORITIES,
  SEVERITIES,
  SortColumn,
  STATUSES,
  UNASSIGNED,
} from './defect.types';

const RANKS: Partial<Record<SortColumn, readonly string[]>> = {
  severity: SEVERITIES,
  priority: PRIORITIES,
  status: STATUSES,
};

/** The numeric part of an id such as DEF-10, so DEF-2 sorts before DEF-10. */
const naturalId = (id: string): number => Number(id.replace(/\D/g, '')) || 0;

function sortKey(defect: Defect, column: SortColumn): string | number | null {
  if (column === 'id') return naturalId(defect.id);
  const value = defect[column];
  if (value === null) return null;
  const rank = RANKS[column];
  return rank ? rank.indexOf(value) : value;
}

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

  async list({ filters, sort, dir, offset, limit }: DefectListQuery): Promise<DefectPage> {
    const matches = [...this.defects.values()].filter((defect) =>
      FILTER_FIELDS.every((field) => {
        const wanted = filters[field];
        if (!wanted) return true;
        return field === 'assignee' && wanted === UNASSIGNED
          ? defect.assignee === null
          : defect[field] === wanted;
      }),
    );
    const sign = dir === 'asc' ? 1 : -1;
    matches.sort((a, b) => {
      const x = sortKey(a, sort);
      const y = sortKey(b, sort);
      // Missing values sort last in both directions.
      if (x === null || y === null) {
        if (x !== y) return x === null ? 1 : -1;
      } else if (x !== y) {
        return (x < y ? -1 : 1) * sign;
      }
      return naturalId(a.id) - naturalId(b.id) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    });
    return { items: matches.slice(offset, offset + limit).map((d) => ({ ...d })), total: matches.length };
  }

  async save(defect: Defect, expectedVersion: number): Promise<boolean> {
    // No await between the check and the write, so the compare-and-set is atomic.
    if (this.defects.get(defect.id)?.version !== expectedVersion) return false;
    this.defects.set(defect.id, { ...defect });
    return true;
  }
}
