import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { evaluateUpload, MAX_DEFECT_BYTES, RejectReason } from './attachment-rules';
import { ATTACHMENTS_REPOSITORY, AttachmentRecord, AttachmentsRepository } from './attachments.repository';

export interface AttachmentDto {
  id: string;
  fileName: string;
  sizeBytes: number;
  uploadedBy: string;
  createdAt: string;
}

export interface RejectedFileDto {
  fileName: string;
  sizeBytes: number;
  reason: RejectReason;
  message: string;
}

export interface UploadResultDto {
  attached: AttachmentDto[];
  rejected: RejectedFileDto[];
}

export interface AttachmentListDto {
  items: AttachmentDto[];
  usedBytes: number;
  limitBytes: number;
}

const toDto = (record: AttachmentRecord): AttachmentDto => ({
  id: record.id,
  fileName: record.fileName,
  sizeBytes: record.sizeBytes,
  uploadedBy: record.uploadedBy,
  createdAt: record.createdAt.toISOString(),
});

@Injectable()
export class AttachmentsService {
  constructor(@Inject(ATTACHMENTS_REPOSITORY) private readonly repository: AttachmentsRepository) {}

  async list(user: AuthUser, defectId: string): Promise<AttachmentListDto> {
    const items = await this.repository.list(user.tenantId, defectId);
    return {
      items: items.map(toDto),
      usedBytes: items.reduce((sum, item) => sum + item.sizeBytes, 0),
      limitBytes: MAX_DEFECT_BYTES,
    };
  }

  async upload(user: AuthUser, defectId: string, files: Express.Multer.File[]): Promise<UploadResultDto> {
    const candidates = files.map((f) => ({ name: f.originalname, size: f.buffer.length }));
    let rejected: RejectedFileDto[] = [];

    const { attached } = await this.repository.insertMany(
      user.tenantId,
      defectId,
      user.sub,
      files.map((f) => ({ fileName: f.originalname, contentType: f.mimetype, content: f.buffer })),
      (usedBytes) => {
        const verdict = evaluateUpload(candidates, usedBytes);
        rejected = verdict.rejected.map((r) => ({
          fileName: candidates[r.index].name,
          sizeBytes: candidates[r.index].size,
          reason: r.reason,
          message: r.message,
        }));
        return verdict.accepted;
      },
    );

    return { attached: attached.map(toDto), rejected };
  }

  removeAllForDefect(user: AuthUser, defectId: string): Promise<void> {
    return this.repository.removeAllForDefect(user.tenantId, defectId);
  }

  async remove(user: AuthUser, defectId: string, attachmentId: string): Promise<void> {
    const removed = await this.repository.remove(user.tenantId, defectId, attachmentId);
    if (!removed) throw new NotFoundException('Attachment not found.');
  }
}
