import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { evaluateUpload, MAX_FILES_PER_DEFECT } from '../attachments/attachment-rules';
import { AttachmentsService, UploadResultDto } from '../attachments/attachments.service';
import { PROJECTS_DIRECTORY, ProjectsDirectory } from './projects-directory';
import {
  CreateDefectInput,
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
const CREATE_FIELDS = ['title', 'description', 'projectId', 'component', 'clientRequestId'] as const;

export interface LogOptionsDto {
  reporter: string;
  projects: { id: string; name: string; member: boolean; components: string[] }[];
}

@Injectable()
export class DefectsService {
  constructor(
    @Inject(DEFECT_REPOSITORY) private readonly repository: DefectRepository,
    @Inject(PROJECTS_DIRECTORY) private readonly directory: ProjectsDirectory,
    private readonly attachments: AttachmentsService,
  ) {}

  /**
   * Everything is validated before any write; files are stored before the defect, under an id
   * generated up front, and removed again if the defect cannot be created.
   */
  async create(
    user: AuthUser,
    input: CreateDefectInput,
    files: Express.Multer.File[],
  ): Promise<{ defect: Defect; created: boolean }> {
    const fields = this.requireCreateFields(input);
    const requestKey = `${user.sub}:${fields.clientRequestId}`;
    const replay = await this.repository.findByRequestKey(requestKey);
    if (replay) return { defect: replay, created: false };

    const project = (await this.directory.listForUser(user.tenantId, user.sub)).find(
      (p) => p.id === fields.projectId,
    );
    if (!project || !project.member) throw new ForbiddenException('You are not a member of this project.');
    if (project.components.length === 0) throw new UnprocessableEntityException('no components defined');
    if (!project.components.includes(fields.component)) {
      throw new BadRequestException('component does not belong to the project');
    }

    if (files.length > MAX_FILES_PER_DEFECT) {
      throw new UnprocessableEntityException({
        code: 'attachment_failed',
        message: `A defect can have up to ${MAX_FILES_PER_DEFECT} files.`,
        files: files.slice(MAX_FILES_PER_DEFECT).map((f) => ({
          fileName: f.originalname,
          message: `A defect can have up to ${MAX_FILES_PER_DEFECT} files.`,
        })),
      });
    }
    const verdict = evaluateUpload(
      files.map((f) => ({ name: f.originalname, size: f.buffer.length })),
      0,
    );
    if (verdict.rejected.length > 0) {
      throw this.attachmentFailed(
        verdict.rejected.map((r) => ({ fileName: files[r.index].originalname, message: r.message })),
      );
    }

    const id = randomUUID();
    let stored: UploadResultDto | undefined;
    try {
      stored = await this.attachments.upload(user, id, files);
    } catch {
      // Falls through to the cleanup below.
    }
    if (!stored || stored.rejected.length > 0) {
      await this.attachments.removeAllForDefect(user, id);
      throw this.attachmentFailed(
        stored
          ? stored.rejected.map((r) => ({ fileName: r.fileName, message: r.message }))
          : files.map((f) => ({ fileName: f.originalname, message: 'The file could not be stored.' })),
      );
    }

    const result = await this.repository.create({
      id,
      displayId: await this.repository.nextDisplayId(),
      title: fields.title,
      description: fields.description,
      projectId: project.id,
      project: project.name,
      component: fields.component,
      severity: null,
      priority: null,
      reporter: user.name ?? user.sub,
      reportedAt: new Date().toISOString(),
      version: 1,
      requestKey,
      attachments: stored.attached.map((a, i) => ({
        id: a.id,
        fileName: a.fileName,
        contentType: files[i].mimetype,
        sizeBytes: a.sizeBytes,
      })),
    });
    // Lost a race to the same request: the winner's defect stands, so drop this attempt's files.
    if (!result.created) await this.attachments.removeAllForDefect(user, id);
    return result;
  }

  /** Defects of the projects the user belongs to, newest first. */
  async list(user: AuthUser): Promise<Defect[]> {
    const memberIds = new Set(
      (await this.directory.listForUser(user.tenantId, user.sub)).filter((p) => p.member).map((p) => p.id),
    );
    return (await this.repository.list()).filter((d) => d.projectId !== undefined && memberIds.has(d.projectId));
  }

  async logOptions(user: AuthUser): Promise<LogOptionsDto> {
    const projects = await this.directory.listForUser(user.tenantId, user.sub);
    return {
      reporter: user.name ?? user.sub,
      projects: projects.map((p) => ({
        id: p.id,
        name: p.name,
        member: p.member,
        components: p.member ? p.components : [],
      })),
    };
  }

  private attachmentFailed(files: { fileName: string; message: string }[]): UnprocessableEntityException {
    return new UnprocessableEntityException({
      code: 'attachment_failed',
      message: 'No defect logged. An attachment failed to upload.',
      files,
    });
  }

  private requireCreateFields(input: CreateDefectInput): CreateDefectInput {
    const fields = {} as CreateDefectInput;
    for (const key of CREATE_FIELDS) {
      const value = input?.[key];
      if (typeof value !== 'string' || value.trim() === '') throw new BadRequestException(`${key} is required`);
      fields[key] = value.trim();
    }
    if (fields.title.length > TITLE_MAX) {
      throw new BadRequestException(`title must be at most ${TITLE_MAX} characters`);
    }
    return fields;
  }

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
