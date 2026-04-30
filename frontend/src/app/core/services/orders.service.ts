import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Order, UpdateOrderPayload, ConflictInfo } from '../models/order.model';
import { environment } from '../../../environments/environment';
import { ConflictAnalyzerService } from './conflict-analyzer.service';

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly http = inject(HttpClient);
  private readonly conflictAnalyzer = inject(ConflictAnalyzerService);
  private readonly baseUrl = `${environment.apiUrl}/orders`;

  readonly orders = signal<Order[]>([]);
  readonly currentOrder = signal<Order | null>(null);
  readonly initialOrder = signal<Order | null>(null);
  readonly conflictData = signal<Order | null>(null);
  readonly conflictInfo = signal<ConflictInfo | null>(null);
  readonly isLoading = signal(false);

  async loadOrders(): Promise<void> {
    this.isLoading.set(true);
    try {
      const orders = await firstValueFrom(this.http.get<Order[]>(this.baseUrl));
      this.orders.set(orders);
    } finally {
      this.isLoading.set(false);
    }
  }

  async loadOrder(id: string): Promise<void> {
    this.isLoading.set(true);
    this.conflictData.set(null);
    this.conflictInfo.set(null);
    try {
      const order = await firstValueFrom(
        this.http.get<Order>(`${this.baseUrl}/${id}`),
      );
      this.currentOrder.set(order);
      this.initialOrder.set({ ...order });
    } finally {
      this.isLoading.set(false);
    }
  }

  async updateOrder(id: string, payload: UpdateOrderPayload): Promise<boolean> {
    this.isLoading.set(true);
    try {
      const updated = await firstValueFrom(
        this.http.put<Order>(`${this.baseUrl}/${id}`, payload),
      );
      this.currentOrder.set(updated);
      this.conflictData.set(null);
      this.conflictInfo.set(null);
      console.log('[UpdateOrder] ✓ Éxito - Pedido actualizado');
      return true;
    } catch (error: unknown) {
      return this.handleUpdateError(error, payload);
    } finally {
      this.isLoading.set(false);
    }
  }

  clearConflict(): void {
    this.conflictData.set(null);
  }

  /**
   * Handles HTTP errors from update requests.
   * Separates error handling logic for better maintainability.
   * @param error The error object from the HTTP request
   * @param payload The payload that was sent
   * @returns False indicating update failure
   */
  private handleUpdateError(error: unknown, payload: UpdateOrderPayload): boolean {
    const httpError = error as HttpErrorResponse;

    if (httpError?.status === 409) {
      return this.handleConflictError(httpError, payload);
    }

    if (httpError?.status === 404) {
      this.handleNotFoundError();
    } else {
      console.error('[UpdateOrder] Error desconocido:', httpError);
    }

    return false;
  }

  /**
   * Handles 409 Conflict errors by analyzing conflicts and preparing conflict info.
   * @param httpError The HTTP error response
   * @param payload The payload that triggered the conflict
   * @returns False indicating update failure
   */
  private handleConflictError(httpError: HttpErrorResponse, payload: UpdateOrderPayload): boolean {
    const serverData = httpError.error?.currentData as Order;
    const initial = this.initialOrder();

    console.log('[UpdateOrder] ⚠️ Conflicto detectado - Mostrando modal');
    this.conflictData.set(serverData);

    if (initial) {
      const conflict = this.conflictAnalyzer.analyzeConflicts(initial, payload, serverData);
      this.conflictInfo.set(conflict);
      console.log('[UpdateOrder] Conflictos por campo:', conflict.fieldConflicts);
    }

    return false;
  }

  /**
   * Handles 404 Not Found errors.
   */
  private handleNotFoundError(): void {
    console.log('[UpdateOrder] ✗ Pedido no encontrado');
  }
}
