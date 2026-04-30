import { Injectable } from '@nestjs/common';
import { ICatalogRepository } from '../../domain/catalog.repository.interface';
import { CatalogItem } from '../../domain/catalog.entity';

const DATABASE_QUERY_SIMULATION_DELAY_MS = 2000;

const CATALOG_DATA: Record<string, CatalogItem[]> = {
  'order-statuses': [
    { id: 'pending', label: 'Pendiente' },
    { id: 'in-process', label: 'En proceso' },
    { id: 'shipped', label: 'Enviado' },
    { id: 'delivered', label: 'Entregado' },
    { id: 'cancelled', label: 'Cancelado' },
  ],
  'shipping-methods': [
    { id: 'ground', label: 'Terrestre' },
    { id: 'air', label: 'Aéreo' },
    { id: 'express', label: 'Express' },
    { id: 'pickup', label: 'Punto de entrega' },
  ],
};

@Injectable()
export class InMemoryCatalogRepository implements ICatalogRepository {
  private readonly catalogs = new Map(Object.entries(CATALOG_DATA));

  async findByType(catalogType: string): Promise<CatalogItem[] | null> {
    await this.simulateDatabaseDelay();
    return this.catalogs.get(catalogType) ?? null;
  }

  private simulateDatabaseDelay(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, DATABASE_QUERY_SIMULATION_DELAY_MS));
  }
}
