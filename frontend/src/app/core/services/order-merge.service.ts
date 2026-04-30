import { Injectable } from '@angular/core';
import { Order, UpdateOrderPayload } from '../models/order.model';
import { EDITABLE_ORDER_FIELDS, EditableOrderField } from '../constants/order-fields.constant';

/**
 * Service for merging order data with user selections.
 * Single Responsibility: handles order merge logic only.
 * Dependency Inversion: depends on interfaces, making it testable and reusable.
 */
@Injectable({ providedIn: 'root' })
export class OrderMergeService {
  /**
   * Builds a merged order payload based on user selections between local and server versions.
   * Eliminates repetitive field-by-field conditional logic by using the constant field definitions.
   *
   * @param formValues The user's current form values (their local changes)
   * @param serverOrder The current server version of the order
   * @param selections User's choice per field: 'yours' (local) or 'server'
   * @param serverVersion The server's version number to use in the update
   * @returns Merged UpdateOrderPayload ready to send to the backend
   */
  mergeOrderBySelections(
    formValues: Record<string, string | null>,
    serverOrder: Order,
    selections: Record<string, 'yours' | 'server'>,
    serverVersion: number,
  ): UpdateOrderPayload {
    const mergedPayload: Record<string, string> = {};

    EDITABLE_ORDER_FIELDS.forEach((field) => {
      const userChoice = selections[field] ?? 'server';
      mergedPayload[field] = userChoice === 'yours'
        ? (formValues[field] ?? '')
        : String(serverOrder[field]);
    });

    return {
      customerName: mergedPayload['customerName'],
      deliveryAddress: mergedPayload['deliveryAddress'],
      status: mergedPayload['status'],
      shippingMethod: mergedPayload['shippingMethod'],
      internalComment: mergedPayload['internalComment'],
      version: serverVersion,
    };
  }
}
