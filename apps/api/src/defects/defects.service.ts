import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { isAllowedTransition, isDefectStatus } from './defect-status';
import {
  ChangeStatusInput,
  Defect,
  DefectRepository,
  PRIORITIES,
  RATING_ROLES,
  Role,
  SEVERITIES,
  UpdateDefectInput,
} from './defect.types';
import { DEFECT_REPOSITORY } from './defect.repository';

const TITLE_MAX = 120;
const TEXT_FIELDS = ['title', 'description', 'component'] as const;

@Injectable()
export class DefectsService {
  constructor(@Inject(DEFECT_REPOSITORY) private readonly repository: DefectRepository) {}

  async get(id: string): Promise<Defect> {
    const defect = await this.repository.findById(id);
    if (!defect) throw new NotFoundException(`Defect ${id} not found`);
    return defect;
  }

  async update(id: string, actor: { role: Role }, input: UpdateDefectInput): Promise<Defect> {
    const defect = await this.get(id);
    this.validate(input);

    const ratingChanged =
      (input.severity !== undefined && input.severity !== defect.severity) ||
      (input.priority !== undefined && input.priority !== defect.priority);
    if (ratingChanged && !RATING_ROLES.includes(actor.role)) {
      throw new ForbiddenException('Only QA/Tester and Manager/Admin can change severity or priority');
    }
    if (input.expectedVersion !== defect.version) {
      throw new ConflictException('The defect was changed by someone else');
    }

    const next: Defect = { ...defect, version: defect.version + 1 };
    for (const key of TEXT_FIELDS) {
      const value = input[key];
      if (value !== undefined) next[key] = value.trim();
    }
    if (input.severity !== undefined) next.severity = input.severity;
    if (input.priority !== undefined) next.priority = input.priority;
    if (!(await this.repository.save(next, defect.version))) {
      throw new ConflictException('The defect was changed by someone else');
    }
    return next;
  }

  async changeStatus(id: string, actor: { sub?: string }, input: ChangeStatusInput): Promise<Defect> {
    const defect = await this.get(id);
    if (!actor.sub) throw new UnauthorizedException();
    if (!Number.isInteger(input.expectedVersion)) {
      throw new BadRequestException('expectedVersion is required');
    }
    const to = input.to;
    if (!isDefectStatus(to)) throw new BadRequestException('to is not a known status');
    if (!isAllowedTransition(defect.status, to)) {
      throw new UnprocessableEntityException(`A defect cannot move from ${defect.status} to ${to}`);
    }
    if (input.expectedVersion !== defect.version) {
      throw new ConflictException('The defect was changed by someone else');
    }

    const next: Defect = {
      ...defect,
      status: to,
      version: defect.version + 1,
      history: [...defect.history, { from: defect.status, to, actorId: actor.sub, at: new Date().toISOString() }],
    };
    if (!(await this.repository.save(next, defect.version))) {
      throw new ConflictException('The defect was changed by someone else');
    }
    return next;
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
    if (input.title !== undefined && input.title.trim().length > TITLE_MAX) {
      throw new BadRequestException(`title must be at most ${TITLE_MAX} characters`);
    }
    if (input.severity != null && !(SEVERITIES as readonly string[]).includes(input.severity)) {
      throw new BadRequestException('severity is not a known value');
    }
    if (input.priority != null && !(PRIORITIES as readonly string[]).includes(input.priority)) {
      throw new BadRequestException('priority is not a known value');
    }
  }
}
