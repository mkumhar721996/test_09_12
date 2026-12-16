import { Module } from '@nestjs/common';
import { CatalogController } from './catalog.controller';
import { CATALOG_REPOSITORY } from './catalog.repository';
import { CatalogService } from './catalog.service';
import { InMemoryCatalogRepository } from './in-memory-catalog.repository';

@Module({
  controllers: [CatalogController],
  providers: [
    CatalogService,
    // In-memory until the PostgreSQL adapter exists; swap the class here.
    { provide: CATALOG_REPOSITORY, useClass: InMemoryCatalogRepository },
  ],
})
export class CatalogModule {}
