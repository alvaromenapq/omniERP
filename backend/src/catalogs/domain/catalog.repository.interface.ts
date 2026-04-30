import { CatalogItem } from './catalog.entity';

export interface ICatalogRepository {
  findByType(type: string): Promise<CatalogItem[] | null>;
}

export const CATALOG_REPOSITORY = Symbol('ICatalogRepository');
