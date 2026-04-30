import { Injectable } from '@angular/core';
import { ConflictInfo, FieldConflict, Order, UpdateOrderPayload } from '../models/order.model';
import { EDITABLE_ORDER_FIELDS, EditableOrderField } from '../constants/order-fields.constant';

/**
 * Service for analyzing order conflicts.
 * Single Responsibility: encapsulates all conflict detection and analysis logic.
 * Dependency Inversion: depends on interfaces (Order, ConflictInfo) not concrete implementations.
 */
@Injectable({ providedIn: 'root' })
export class ConflictAnalyzerService {
  /**
   * Analyzes conflicts between initial order, sent payload, and server order data.
   * Identifies what changed locally, what changed on the server, and which fields have conflicts.
   *
   * @param initialOrder The original order state before user edits
   * @param sentPayload The payload the user attempted to send
   * @param serverOrder The current state of the order on the server
   * @returns ConflictInfo containing detailed conflict analysis
   */
  analyzeConflicts(
    initialOrder: Order,
    sentPayload: UpdateOrderPayload,
    serverOrder: Order,
  ): ConflictInfo {
    const localChanges = this.detectLocalChanges(initialOrder, sentPayload);
    const serverChanges = this.detectServerChanges(initialOrder, serverOrder);
    const fieldConflicts = this.buildFieldConflicts(initialOrder, sentPayload, serverOrder);

    return {
      localChanges,
      serverChanges,
      fieldConflicts,
    };
  }

  /**
   * Detects which fields were changed by the user locally.
   * @param initialOrder Original order state
   * @param sentPayload User's attempted changes
   * @returns Map of changed fields with old and new values
   */
  private detectLocalChanges(
    initialOrder: Order,
    sentPayload: UpdateOrderPayload,
  ): Record<string, { old: string; new: string }> {
    const changes: Record<string, { old: string; new: string }> = {};

    EDITABLE_ORDER_FIELDS.forEach((field) => {
      const initialValue = String(initialOrder[field]);
      const sentValue = String(sentPayload[field]);

      if (sentValue !== initialValue) {
        changes[field] = {
          old: initialValue,
          new: sentValue,
        };
      }
    });

    return changes;
  }

  /**
   * Detects which fields were changed on the server.
   * @param initialOrder Original order state
   * @param serverOrder Current server state
   * @returns Map of changed fields with old and new values
   */
  private detectServerChanges(
    initialOrder: Order,
    serverOrder: Order,
  ): Record<string, { old: string; new: string }> {
    const changes: Record<string, { old: string; new: string }> = {};

    EDITABLE_ORDER_FIELDS.forEach((field) => {
      const initialValue = String(initialOrder[field]);
      const serverValue = String(serverOrder[field]);

      if (serverValue !== initialValue) {
        changes[field] = {
          old: initialValue,
          new: serverValue,
        };
      }
    });

    return changes;
  }

  /**
   * Builds field-by-field conflict information.
   * Only includes fields where at least one party (user or server) made changes.
   *
   * @param initialOrder Original order state
   * @param sentPayload User's attempted changes
   * @param serverOrder Current server state
   * @returns Map of field conflicts with original, user, and server values
   */
  private buildFieldConflicts(
    initialOrder: Order,
    sentPayload: UpdateOrderPayload,
    serverOrder: Order,
  ): Record<string, FieldConflict> {
    const conflicts: Record<string, FieldConflict> = {};

    EDITABLE_ORDER_FIELDS.forEach((field) => {
      const initialValue = String(initialOrder[field]);
      const userValue = String(sentPayload[field]);
      const serverValue = String(serverOrder[field]);

      const userChanged = userValue !== initialValue;
      const serverChanged = serverValue !== initialValue;

      if (userChanged || serverChanged) {
        conflicts[field] = {
          original: initialValue,
          yourChange: userValue,
          serverChange: serverValue,
          chosen: undefined,
        };
      }
    });

    return conflicts;
  }
}
