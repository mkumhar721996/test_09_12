import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Defect,
  PRIORITIES,
  RATING_ROLES,
  Role,
  SEVERITIES,
  TITLE_MAX_LENGTH,
} from './defect.types';
import { DefectsRepository } from './defects.repository';
import { UpdateDefectInput } from './update-defect.dto';

const TEXT_FIELDS = ['title', 'description', 'component'] as const;

@Injectable()
export class DefectsService {
  constructor(private readonly repository: DefectsRepository) {}

  async get(id: string): Promise<Defect> {
    const defect = await this.repository.findById(id);
    if (!defect) throw new NotFoundException(`Defect ${id} not found`);
    return defect;
  }

  // Check order matters: 404, then 400, then 403, then 409.
  async update(id: string, actor: { role: Role }, input: UpdateDefectInput): Promise<Defect> {
    const defect = await this.get(id);
    this.validate(input);

    if (!RATING_ROLES.includes(actor.role)) {
      const changesRating =
        (input.severity !== undefined && input.severity !== defect.severity) ||
        (input.priority !== undefined && input.priority !== defect.priority);
      if (changesRating) {
        throw new ForbiddenException('Only QA/Tester and Manager/Admin can change severity and priority');
      }
    }

    if (input.expectedVersion !== defect.version) {
      throw new ConflictException('The defect was changed by someone else');
    }

    const updated: Defect = { ...defect, version: defect.version + 1 };
    for (const field of TEXT_FIELDS) {
      if (input[field] !== undefined) updated[field] = input[field].trim();
    }
    if (input.severity !== undefined) updated.severity = input.severity;
    if (input.priority !== undefined) updated.priority = input.priority;
    await this.repository.save(updated);
    return updated;
  }

  private validate(input: UpdateDefectInput): void {
    for (const field of TEXT_FIELDS) {
      const value = input[field];
      if (value !== undefined && (typeof value !== 'string' || !value.trim())) {
        throw new BadRequestException(`${field} must not be blank`);
      }
    }
    if (input.title !== undefined && input.title.length > TITLE_MAX_LENGTH) {
      throw new BadRequestException(`title must be at most ${TITLE_MAX_LENGTH} characters`);
    }
    if (input.severity != null && !(SEVERITIES as readonly string[]).includes(input.severity)) {
      throw new BadRequestException('severity is not a known value');
    }
    if (input.priority != null && !(PRIORITIES as readonly string[]).includes(input.priority)) {
      throw new BadRequestException('priority is not a known value');
    }
  }
}
