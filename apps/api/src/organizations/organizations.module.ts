import { Module } from '@nestjs/common';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsService } from './organizations.service';
import { ORGANIZATIONS_REPOSITORY, OrganizationsRepository } from './organizations.repository';

@Module({
  controllers: [OrganizationsController],
  providers: [OrganizationsService, { provide: ORGANIZATIONS_REPOSITORY, useClass: OrganizationsRepository }],
})
export class OrganizationsModule {}
