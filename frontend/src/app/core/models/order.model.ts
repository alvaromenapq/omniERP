export interface CatalogItem {
  id: string;
  label: string;
}

export interface CatalogsMap {
  'order-statuses'?: CatalogItem[];
  'shipping-methods'?: CatalogItem[];
}

export interface Order {
  id: string;
  customerName: string;
  deliveryAddress: string;
  status: string;
  shippingMethod: string;
  internalComment: string;
  version: number;
  updatedAt: string;
}

export interface UpdateOrderPayload {
  customerName: string;
  deliveryAddress: string;
  status: string;
  shippingMethod: string;
  internalComment: string;
  version: number;
}

export interface FieldConflict {
  original: string;
  yourChange: string;
  serverChange: string;
  chosen?: 'yours' | 'server'; // Lo que el usuario eligió
}

export interface ConflictInfo {
  localChanges: Record<string, { old: string; new: string }>;
  serverChanges: Record<string, { old: string; new: string }>;
  fieldConflicts: Record<string, FieldConflict>; // Por cada campo
}
