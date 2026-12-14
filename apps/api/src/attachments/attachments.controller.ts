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
import { MAX_DEFECT_BYTES } from './attachment-rules';
import { AttachmentListDto, AttachmentsService, UploadResultDto } from './attachments.service';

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

  // The multer cap is the per-defect limit so an over-10 MB file reaches the service and is reported per file.
  @Post()
  @AllowedRoles(...EDITOR_ROLES)
  @UseInterceptors(FilesInterceptor('files', 20, { limits: { fileSize: MAX_DEFECT_BYTES } }))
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
