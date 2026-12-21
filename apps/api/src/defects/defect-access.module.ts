import { Module } from '@nestjs/common';
import { DefectAccess } from './defect-access';
import { DEFECT_REPOSITORY } from './defect.repository';
import { InMemoryDefectRepository } from './in-memory-defect.repository';
import { InMemoryProjectsDirectory } from './in-memory-projects-directory';
import { PROJECTS_DIRECTORY } from './projects-directory';

// TEMPORARY: the repository is an in-memory stub, so logged defects are lost on restart, until
// defect persistence lands in a sibling story. The projects directory is an empty in-memory stub
// until Access, Roles and Projects provides projects, components and membership.
// Kept in one module so the defect routes and the attachment routes share the same instances.
@Module({
  providers: [
    DefectAccess,
    { provide: DEFECT_REPOSITORY, useFactory: () => new InMemoryDefectRepository() },
    { provide: PROJECTS_DIRECTORY, useFactory: () => new InMemoryProjectsDirectory() },
  ],
  exports: [DefectAccess, DEFECT_REPOSITORY, PROJECTS_DIRECTORY],
})
export class DefectAccessModule {}
