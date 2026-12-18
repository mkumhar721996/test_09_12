import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { Defect, DefectRepository, NewDefect } from './defect.types';

@Injectable()
export class InMemoryDefectRepository implements DefectRepository {
  private readonly defects = new Map<string, Defect>();

  /** `seed` maps a tenant id to the defects that tenant already has. */
  constructor(seed: Record<string, Defect[]> = {}) {
    for (const [tenantId, defects] of Object.entries(seed)) {
      for (const defect of defects) this.defects.set(this.key(tenantId, defect.id), defect);
    }
  }

  private key(tenantId: string, id: string): string {
    return `${tenantId}:${id}`;
  }

  async findById(tenantId: string, id: string): Promise<Defect | null> {
    return this.defects.get(this.key(tenantId, id)) ?? null;
  }

  async create(tenantId: string, _reportedBy: string, input: NewDefect): Promise<Defect> {
    const defect: Defect = { id: randomUUID(), ...input, attachments: [] };
    this.defects.set(this.key(tenantId, defect.id), defect);
    return defect;
  }
}
