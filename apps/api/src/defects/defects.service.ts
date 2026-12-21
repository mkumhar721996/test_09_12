import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AuthUser } from '../auth/auth-user';
import { evaluateUpload, MAX_FILES_PER_DEFECT } from '../attachments/attachment-rules';
import { AttachmentsService } from '../attachments/attachments.service';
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
import { PROJECTS_DIRECTORY, ProjectsDirectory } from './projects-directory';

export interface LogOptions {
  reporter: string;
  projects: { id: string; name: string; member: boolean; components: string[] }[];
}

const REQUIRED_FIELDS = ['title', 'description', 'projectId', 'component', 'clientRequestId'] as const;

const TITLE_MAX = 120;
const TEXT_FIELDS = ['title', 'description', 'component'] as const;

@Injectable()
export class DefectsService {
  constructor(
    @Inject(DEFECT_REPOSITORY) private readonly repository: DefectRepository,
    @Inject(PROJECTS_DIRECTORY) private readonly directory: ProjectsDirectory,
    private readonly attachments: AttachmentsService,
  ) {}

  /** Validates everything and stores the files before the defect exists, so a failed form logs nothing. */
  async create(
    user: AuthUser,
    input: CreateDefectInput,
    files: Express.Multer.File[],
  ): Promise<{ defect: Defect; created: boolean }> {
    const fields = this.requireFields(input);
    const requestKey = `${user.sub}:${fields.clientRequestId}`;

    const replay = await this.repository.findByRequestKey(requestKey);
    if (replay) return { defect: replay, created: false };

    const projects = await this.directory.listForUser(user.tenantId, user.sub);
    const project = projects.find((p) => p.id === fields.projectId);
    if (!project || !project.member) throw new ForbiddenException('You are not a member of this project.');
    if (project.components.length === 0) {
      throw new UnprocessableEntityException('No components defined for this project.');
    }
    if (!project.components.includes(fields.component)) {
      throw new BadRequestException('component does not belong to the project');
    }

    if (files.length > MAX_FILES_PER_DEFECT) {
      throw new UnprocessableEntityException(`A defect can have up to ${MAX_FILES_PER_DEFECT} files.`);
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
    const allFailed = () =>
      this.attachmentFailed(
        files.map((f) => ({ fileName: f.originalname, message: 'The file could not be stored.' })),
      );
    let stored;
    try {
      stored = await this.attachments.upload(user, id, files);
    } catch {
      await this.attachments.removeAllForDefect(user, id);
      throw allFailed();
    }
    if (stored.rejected.length > 0) {
      await this.attachments.removeAllForDefect(user, id);
      throw allFailed();
    }

    const defect: Defect = {
      id,
      displayId: await this.repository.nextDisplayId(),
      title: fields.title,
      description: fields.description,
      severity: null,
      priority: null,
      project: project.name,
      projectId: project.id,
      component: fields.component,
      attachments: stored.attached.map((a) => ({
        id: a.id,
        fileName: a.fileName,
        contentType: files.find((f) => f.originalname === a.fileName)?.mimetype ?? 'application/octet-stream',
        sizeBytes: a.sizeBytes,
      })),
      reporter: user.name ?? user.sub,
      reportedAt: new Date().toISOString(),
      version: 1,
      requestKey,
    };
    const result = await this.repository.create(defect);
    if (!result.created) await this.attachments.removeAllForDefect(user, id);
    return result;
  }

  /** Defects of the projects the user belongs to, newest first. */
  async list(user: AuthUser): Promise<Defect[]> {
    const projects = await this.directory.listForUser(user.tenantId, user.sub);
    const mine = new Set(projects.filter((p) => p.member).map((p) => p.id));
    return (await this.repository.list()).filter((d) => d.projectId !== undefined && mine.has(d.projectId));
  }

  async logOptions(user: AuthUser): Promise<LogOptions> {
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

  private requireFields(input: CreateDefectInput): CreateDefectInput {
    const fields = {} as CreateDefectInput;
    for (const key of REQUIRED_FIELDS) {
      const value = input?.[key];
      if (typeof value !== 'string' || value.trim() === '') throw new BadRequestException(`${key} is required`);
      fields[key] = value.trim();
    }
    if (fields.title.length > TITLE_MAX) {
      throw new BadRequestException(`title must be at most ${TITLE_MAX} characters`);
    }
    return fields;
  }

  private attachmentFailed(files: { fileName: string; message: string }[]): UnprocessableEntityException {
    return new UnprocessableEntityException({
      statusCode: 422,
      code: 'attachment_failed',
      message: 'An attachment failed to upload.',
      files,
    });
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
