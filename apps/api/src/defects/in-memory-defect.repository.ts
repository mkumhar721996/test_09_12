import { Injectable } from '@nestjs/common';
import { Defect, DefectRepository } from './defect.types';

@Injectable()
export class InMemoryDefectRepository implements DefectRepository {
  private readonly defects = new Map<string, Defect>();

  constructor(defects: Defect[] = []) {
    for (const defect of defects) this.defects.set(defect.id, defect);
  }

  async findById(id: string): Promise<Defect | null> {
    return this.defects.get(id) ?? null;
  }
}
