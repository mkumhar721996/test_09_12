import { Module } from '@nestjs/common';
import { AttachmentsModule } from '../attachments/attachments.module';
import { RolesGuard } from '../auth/roles.guard';
import { DEFECT_REPOSITORY } from './defect.repository';
import { InMemoryProjectsDirectory } from './in-memory-projects-directory';
import { PROJECTS_DIRECTORY } from './projects-directory';
import { DefectsController } from './defects.controller';
import { DefectsService } from './defects.service';
import { InMemoryDefectRepository } from './in-memory-defect.repository';

// TEMPORARY: the repository is an in-memory stub, so logged defects are lost on restart, until
// defect persistence lands in a sibling story. The projects directory is an empty in-memory stub
// until Access, Roles and Projects provides projects, components and membership.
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
