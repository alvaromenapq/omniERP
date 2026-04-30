import { Module } from '@nestjs/common';
import { CatalogsController } from './infrastructure/controllers/catalogs.controller';
import { GetCatalogUseCase } from './application/use-cases/get-catalog.use-case';
import { InMemoryCatalogRepository } from './infrastructure/persistence/in-memory-catalog.repository';
import { InMemoryCacheService } from '../shared/cache/in-memory-cache.service';
import { CATALOG_REPOSITORY } from './domain/catalog.repository.interface';
import { CACHE_SERVICE } from '../shared/cache/cache.service.interface';

@Module({
  controllers: [CatalogsController],
  providers: [
    GetCatalogUseCase,
    {
      provide: CATALOG_REPOSITORY,
      useClass: InMemoryCatalogRepository,
    },
    {
      provide: CACHE_SERVICE,
      useClass: InMemoryCacheService,
    },
  ],
})
export class CatalogsModule {}
