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
import { MAX_FILE_BYTES } from './attachment-rules';
import { AttachmentListDto, AttachmentsService, UploadResultDto } from './attachments.service';
import { CappedMemoryStorage } from './capped-memory-storage';

const MAX_FILES_PER_REQUEST = 5;

const EDITOR_ROLES = ['Reporter', 'Developer', 'QA/Tester', 'Manager/Admin'];

// Reaching RolesGuard means the request is authenticated, so `user` is set.
const userOf = (req: AuthenticatedRequest): AuthUser => req.user as AuthUser;

@Controller('defects/:defectId/attachments')
@UseGuards(RolesGuard)
export class AttachmentsController {
  constructor(private readonly attachments: AttachmentsService) {}

  @Get()
  list(
    @Req() req: AuthenticatedRequest,
    @Param('defectId', ParseUUIDPipe) defectId: string,
  ): Promise<AttachmentListDto> {
    return this.attachments.list(userOf(req), defectId);
  }

  // Memory per request is bounded to MAX_FILES x MAX_FILE_BYTES: larger files are counted but not
  // buffered, so they still reach the service and are reported per file without dropping the rest.
  @Post()
  @AllowedRoles(...EDITOR_ROLES)
  @UseInterceptors(
    FilesInterceptor('files', MAX_FILES_PER_REQUEST, {
      storage: new CappedMemoryStorage(MAX_FILE_BYTES + 1),
      limits: { files: MAX_FILES_PER_REQUEST },
    }),
  )
  upload(
    @Req() req: AuthenticatedRequest,
    @Param('defectId', ParseUUIDPipe) defectId: string,
    @UploadedFiles() files: Express.Multer.File[] = [],
  ): Promise<UploadResultDto> {
    return this.attachments.upload(userOf(req), defectId, files);
  }

  @Delete(':attachmentId')
  @HttpCode(204)
  @AllowedRoles(...EDITOR_ROLES)
  remove(
    @Req() req: AuthenticatedRequest,
    @Param('defectId', ParseUUIDPipe) defectId: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
  ): Promise<void> {
    return this.attachments.remove(userOf(req), defectId, attachmentId);
  }
}
