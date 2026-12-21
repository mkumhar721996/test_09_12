import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { MAX_FILE_BYTES, MAX_FILES_PER_DEFECT } from '../attachments/attachment-rules';
import { CappedMemoryStorage } from '../attachments/capped-memory-storage';
import { AuthenticatedRequest, AuthUser } from '../auth/auth-user';
import { RolesGuard } from '../auth/roles.guard';
import { CurrentUser } from './current-user';
import { DefectAccess } from './defect-access';
import { CreateDefectInput, Defect, Role, UpdateDefectInput } from './defect.types';
import { DefectsService, LogOptionsDto } from './defects.service';

// Reaching RolesGuard means the request is authenticated, so `user` is set.
const userOf = (req: AuthenticatedRequest): AuthUser => req.user as AuthUser;

@Controller('defects')
export class DefectsController {
  constructor(
    private readonly defects: DefectsService,
    private readonly access: DefectAccess,
  ) {}

  // Any signed-in role may log; the service checks project membership. One extra file slot lets a
  // sixth file reach the service and be refused with a message instead of a multer error.
  @Post()
  @UseGuards(RolesGuard)
  @UseInterceptors(
    FilesInterceptor('files', MAX_FILES_PER_DEFECT + 1, {
      storage: new CappedMemoryStorage(MAX_FILE_BYTES + 1),
      limits: { files: MAX_FILES_PER_DEFECT + 1 },
    }),
  )
  async create(
    @Req() req: AuthenticatedRequest,
    @Body() body: CreateDefectInput,
    @UploadedFiles() files: Express.Multer.File[] = [],
    @Res({ passthrough: true }) res: Response,
  ): Promise<Defect> {
    const { defect, created } = await this.defects.create(userOf(req), body, files);
    res.status(created ? 201 : 200);
    return defect;
  }

  // The GET routes below are declared before `:id` so "log-options" and the list are not read as an id.
  @Get('log-options')
  @UseGuards(RolesGuard)
  logOptions(@Req() req: AuthenticatedRequest): Promise<LogOptionsDto> {
    return this.defects.logOptions(userOf(req));
  }

  @Get()
  @UseGuards(RolesGuard)
  list(@Req() req: AuthenticatedRequest): Promise<Defect[]> {
    return this.defects.list(userOf(req));
  }

  // Declared before `:id` so "session" is not read as a defect id.
  @Get('session')
  session(@CurrentUser() user: { role: Role }): { role: Role } {
    return user;
  }

  // Both routes answer 404 unless the caller is a member of the defect's project.
  @Get(':id')
  async findOne(@Req() req: AuthenticatedRequest, @Param('id') id: string): Promise<Defect> {
    await this.access.require(req.user, id);
    return this.defects.get(id);
  }

  @Patch(':id')
  async update(
    @Req() req: AuthenticatedRequest,
    @CurrentUser() user: { role: Role },
    @Param('id') id: string,
    @Body() body: UpdateDefectInput,
  ): Promise<Defect> {
    await this.access.require(req.user, id);
    return this.defects.update(id, user, body);
  }
}
