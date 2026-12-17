import { Module } from '@nestjs/common';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsRepository } from './organizations.repository';
import { OrganizationsService } from './organizations.service';

@Module({
  controllers: [OrganizationsController],
  providers: [
    OrganizationsService,
    // Placeholder until STORY-047's persistence provides the real repository: every id is unknown.
    { provide: OrganizationsRepository, useValue: { findDetailById: async () => null } },
  ],
})
export class OrganizationsModule {}
