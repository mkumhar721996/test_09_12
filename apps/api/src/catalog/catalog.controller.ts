import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { RequestUser } from '../access/request-user';
import { Roles } from '../access/roles.decorator';
import { RolesGuard } from '../access/roles.guard';
import { CatalogService } from './catalog.service';

const MAINTAINERS = ['manager', 'admin'] as const;

/** There is deliberately no DELETE route: archiving is the only removal. */
@Controller()
@UseGuards(RolesGuard)
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('projects')
  listProjects(
    @Req() req: { user: RequestUser },
    @Query('includeArchived') includeArchived?: string,
  ) {
    const mayViewArchived = (MAINTAINERS as readonly string[]).includes(req.user.role);
    return this.catalog.listProjects(includeArchived === 'true' && mayViewArchived);
  }

  @Post('projects')
  @Roles(...MAINTAINERS)
  addProject(@Body() body: { name?: string }) {
    return this.catalog.addProject(body?.name ?? '');
  }

  @Patch('projects/:id')
  @Roles(...MAINTAINERS)
  renameProject(@Param('id') id: string, @Body() body: { name?: string }) {
    return this.catalog.renameProject(id, body?.name ?? '');
  }

  @Post('projects/:id/archive')
  @Roles(...MAINTAINERS)
  archiveProject(@Param('id') id: string) {
    return this.catalog.setProjectArchived(id, true);
  }

  @Post('projects/:id/restore')
  @Roles(...MAINTAINERS)
  restoreProject(@Param('id') id: string) {
    return this.catalog.setProjectArchived(id, false);
  }

  @Post('components')
  @Roles(...MAINTAINERS)
  addComponent(@Body() body: { projectId?: string; name?: string }) {
    return this.catalog.addComponent(body?.projectId ?? '', body?.name ?? '');
  }

  @Patch('components/:id')
  @Roles(...MAINTAINERS)
  updateComponent(
    @Param('id') id: string,
    @Body() body: { projectId?: string; name?: string },
  ) {
    return this.catalog.updateComponent(id, {
      projectId: body?.projectId ?? '',
      name: body?.name ?? '',
    });
  }

  @Post('components/:id/archive')
  @Roles(...MAINTAINERS)
  archiveComponent(@Param('id') id: string) {
    return this.catalog.setComponentArchived(id, true);
  }

  @Post('components/:id/restore')
  @Roles(...MAINTAINERS)
  restoreComponent(@Param('id') id: string) {
    return this.catalog.setComponentArchived(id, false);
  }

  @Get('catalog/options')
  options() {
    return this.catalog.listActiveOptions();
  }

  @Get('components/:id')
  getComponent(@Param('id') id: string) {
    return this.catalog.getComponent(id);
  }
}
