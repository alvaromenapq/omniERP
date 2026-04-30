/**
 * List of editable order fields used across the application.
 * This constant ensures consistency when handling order data validation, form building, and merge operations.
 */
export const EDITABLE_ORDER_FIELDS = [
  'customerName',
  'deliveryAddress',
  'status',
  'shippingMethod',
  'internalComment',
] as const;

export type EditableOrderField = typeof EDITABLE_ORDER_FIELDS[number];
