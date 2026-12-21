import { Module } from '@nestjs/common';
import { DEFECT_REPOSITORY } from './defect.repository';
import { AttachmentsModule } from '../attachments/attachments.module';
import { RolesGuard } from '../auth/roles.guard';
import { InMemoryProjectsDirectory } from './in-memory-projects-directory';
import { PROJECTS_DIRECTORY } from './projects-directory';
import { DefectsController } from './defects.controller';
import { DefectsService } from './defects.service';
import { InMemoryDefectRepository } from './in-memory-defect.repository';

// TEMPORARY: the repository is an empty in-memory stub (no seed or creation path yet), so
// GET/PATCH /defects/:id return 404 until defect creation/persistence lands in a sibling story.
// TEMPORARY: the projects directory is an empty in-memory stub until Access, Roles and Projects
// provides the real projects, components and membership.
@Module({
  imports: [AttachmentsModule],
  controllers: [DefectsController],
  providers: [
    DefectsService,
    RolesGuard,
    { provide: DEFECT_REPOSITORY, useFactory: () => new InMemoryDefectRepository() },
    { provide: PROJECTS_DIRECTORY, useFactory: () => new InMemoryProjectsDirectory() },
  ],
})
export class DefectsModule {}
