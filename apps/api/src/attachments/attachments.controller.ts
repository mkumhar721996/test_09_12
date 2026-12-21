import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AllowedRoles } from '../auth/allowed-roles.decorator';
import { AuthenticatedRequest, AuthUser } from '../auth/auth-user';
import { RolesGuard } from '../auth/roles.guard';
import { DefectAccess } from '../defects/defect-access';
import { MAX_FILE_BYTES, MAX_FILES_PER_DEFECT } from './attachment-rules';
import { AttachmentListDto, AttachmentsService, UploadResultDto } from './attachments.service';
import { CappedMemoryStorage } from './capped-memory-storage';

const EDITOR_ROLES = ['Reporter', 'Developer', 'QA/Tester', 'Manager/Admin'];

// Reaching RolesGuard means the request is authenticated, so `user` is set.
const userOf = (req: AuthenticatedRequest): AuthUser => req.user as AuthUser;

@Controller('defects/:defectId/attachments')
@UseGuards(RolesGuard)
export class AttachmentsController {
  constructor(
    private readonly attachments: AttachmentsService,
    private readonly access: DefectAccess,
  ) {}

  // Every route first proves the caller may see the defect (404 otherwise), so a defect id alone
  // never reaches another project's or tenant's files.
  @Get()
  async list(
    @Req() req: AuthenticatedRequest,
    @Param('defectId', ParseUUIDPipe) defectId: string,
  ): Promise<AttachmentListDto> {
    await this.access.require(userOf(req), defectId);
    return this.attachments.list(userOf(req), defectId);
  }

  // Memory per request is bounded to MAX_FILES x MAX_FILE_BYTES: larger files are counted but not
  // buffered, so they still reach the service and are reported per file without dropping the rest.
  @Post()
  @AllowedRoles(...EDITOR_ROLES)
  @UseInterceptors(
    FilesInterceptor('files', MAX_FILES_PER_DEFECT, {
      storage: new CappedMemoryStorage(MAX_FILE_BYTES + 1),
      limits: { files: MAX_FILES_PER_DEFECT },
    }),
  )
  async upload(
    @Req() req: AuthenticatedRequest,
    @Param('defectId', ParseUUIDPipe) defectId: string,
    @UploadedFiles() files: Express.Multer.File[] = [],
  ): Promise<UploadResultDto> {
    await this.access.require(userOf(req), defectId);
    return this.attachments.upload(userOf(req), defectId, files);
  }

  @Delete(':attachmentId')
  @HttpCode(204)
  @AllowedRoles(...EDITOR_ROLES)
  async remove(
    @Req() req: AuthenticatedRequest,
    @Param('defectId', ParseUUIDPipe) defectId: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
  ): Promise<void> {
    await this.access.require(userOf(req), defectId);
    return this.attachments.remove(userOf(req), defectId, attachmentId);
  }
}
