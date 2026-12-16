import { Module } from '@nestjs/common';
import { databaseProvider } from './database.provider';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsRepository } from './organizations.repository';
import { OrganizationsService } from './organizations.service';
import { PgOrganizationsRepository } from './pg-organizations.repository';

@Module({
  controllers: [OrganizationsController],
  providers: [
    databaseProvider,
    OrganizationsService,
    { provide: OrganizationsRepository, useClass: PgOrganizationsRepository },
  ],
})
export class OrganizationsModule {}
