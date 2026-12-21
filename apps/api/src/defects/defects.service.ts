import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Defect,
  DefectRepository,
  PRIORITIES,
  RATING_ROLES,
  Role,
  SEVERITIES,
  UpdateDefectInput,
} from './defect.types';
import { DEFECT_REPOSITORY } from './defect.repository';

const TEXT_FIELDS = ['title', 'description', 'component'] as const;
const TEXT_MAX: Record<(typeof TEXT_FIELDS)[number], number> = { title: 120, description: 5000, component: 80 };

@Injectable()
export class DefectsService {
  constructor(@Inject(DEFECT_REPOSITORY) private readonly repository: DefectRepository) {}

  async get(tenantId: string, id: string): Promise<Defect> {
    const defect = await this.repository.findById(tenantId, id);
    if (!defect) throw new NotFoundException(`Defect ${id} not found`);
    return defect;
  }

  async update(tenantId: string, id: string, actor: { role: Role }, input: UpdateDefectInput): Promise<Defect> {
    const defect = await this.get(tenantId, id);
    this.validate(input);

    const ratingChanged =
      (input.severity !== undefined && input.severity !== defect.severity) ||
      (input.priority !== undefined && input.priority !== defect.priority);
    if (ratingChanged && !RATING_ROLES.includes(actor.role)) {
      throw new ForbiddenException('Only QA/Tester and Manager/Admin can change severity or priority');
    }
    if (input.expectedVersion !== defect.version) throw this.conflict(defect.version);

    const next: Defect = { ...defect, version: defect.version + 1 };
    for (const key of TEXT_FIELDS) {
      const value = input[key];
      if (value !== undefined) next[key] = value.trim();
    }
    if (input.severity !== undefined) next.severity = input.severity;
    if (input.priority !== undefined) next.priority = input.priority;
    if (!(await this.repository.save(tenantId, next, defect.version))) {
      // Another save landed between our read and write: report the version now stored.
      throw this.conflict((await this.get(tenantId, id)).version);
    }
    return next;
  }

  private conflict(currentVersion: number): ConflictException {
    return new ConflictException({
      statusCode: 409,
      message: 'The defect was changed by someone else',
      error: 'Conflict',
      currentVersion,
    });
  }

  private validate(input: UpdateDefectInput): void {
    if (!Number.isInteger(input.expectedVersion)) {
      throw new BadRequestException('expectedVersion is required');
    }
    for (const key of TEXT_FIELDS) {
      const value = input[key];
      if (value === undefined) continue;
      if (typeof value !== 'string' || value.trim() === '') {
        throw new BadRequestException(`${key} must not be blank`);
      }
    }
    for (const key of TEXT_FIELDS) {
      const value = input[key];
      if (value !== undefined && value.trim().length > TEXT_MAX[key]) {
        throw new BadRequestException(`${key} must be at most ${TEXT_MAX[key]} characters`);
      }
    }
    if (input.severity != null && !(SEVERITIES as readonly string[]).includes(input.severity)) {
      throw new BadRequestException('severity is not a known value');
    }
    if (input.priority != null && !(PRIORITIES as readonly string[]).includes(input.priority)) {
      throw new BadRequestException('priority is not a known value');
    }
  }
}
