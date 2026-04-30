import { Inject, Injectable } from '@nestjs/common';
import { ICatalogRepository, CATALOG_REPOSITORY } from '../../domain/catalog.repository.interface';
import { ICacheService, CACHE_SERVICE } from '../../../shared/cache/cache.service.interface';
import { Catalog, CatalogItem } from '../../domain/catalog.entity';
import { CACHE_TTL } from '../../../shared/constants/cache-ttl.constants';

@Injectable()
export class GetCatalogUseCase {
  constructor(
    @Inject(CATALOG_REPOSITORY)
    private readonly catalogRepository: ICatalogRepository,

    @Inject(CACHE_SERVICE)
    private readonly cacheService: ICacheService,
  ) {}

  async execute(catalogType: string): Promise<Catalog | null> {
    const cacheKey = this.buildCacheKey(catalogType);
    const cachedItems = this.cacheService.get<CatalogItem[]>(cacheKey);

    if (cachedItems) {
      return new Catalog(catalogType, cachedItems);
    }

    const catalogItems = await this.catalogRepository.findByType(catalogType);

    if (!catalogItems) {
      return null;
    }

    this.cacheService.set(cacheKey, catalogItems, CACHE_TTL.ONE_HOUR);

    return new Catalog(catalogType, catalogItems);
  }

  private buildCacheKey(catalogType: string): string {
    return `catalog:${catalogType}`;
  }
}
