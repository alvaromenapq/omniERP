import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { CatalogItem, CatalogsMap } from '../models/order.model';
import { environment } from '../../../environments/environment';

interface CatalogResponse {
  type: string;
  items: CatalogItem[];
}

@Injectable({ providedIn: 'root' })
export class CatalogsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/catalogs`;

  readonly catalogs = signal<CatalogsMap>({});
  readonly isLoading = signal(false);

  async loadAll(): Promise<void> {
    this.isLoading.set(true);
    try {
      // Carga ambos catálogos en paralelo (la primera vez tarda ~2s por el delay del backend)
      const [orderStatuses, shippingMethods] = await Promise.all([
        firstValueFrom(this.http.get<CatalogResponse>(`${this.baseUrl}/order-statuses`)),
        firstValueFrom(this.http.get<CatalogResponse>(`${this.baseUrl}/shipping-methods`)),
      ]);

      this.catalogs.set({
        'order-statuses': orderStatuses.items,
        'shipping-methods': shippingMethods.items,
      });
    } finally {
      this.isLoading.set(false);
    }
  }
}
