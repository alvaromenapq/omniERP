import { Order } from '../../domain/entities/order.entity';

const INITIAL_ORDERS_DATA = [
  {
    id: 'a1b2c3d4-0001-0001-0001-000000000001',
    customerName: 'Ana García López',
    deliveryAddress: 'Calle Mayor 42, 28013 Madrid',
    status: 'pending',
    shippingMethod: 'ground',
    internalComment: 'Cliente preferencial. Entregar antes de las 12h.',
    version: 0,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'b2c3d4e5-0002-0002-0002-000000000002',
    customerName: 'Carlos Mendoza Ruiz',
    deliveryAddress: 'Avenida Diagonal 123, 08008 Barcelona',
    status: 'in-process',
    shippingMethod: 'express',
    internalComment: 'Frágil. Requiere firma del destinatario.',
    version: 2,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'c3d4e5f6-0003-0003-0003-000000000003',
    customerName: 'Laura Fernández Torres',
    deliveryAddress: 'Plaza del Carmen 7, 46002 Valencia',
    status: 'shipped',
    shippingMethod: 'air',
    internalComment: '',
    version: 1,
    updatedAt: new Date().toISOString(),
  },
] as const;

export function createInitialOrders(): Order[] {
  return INITIAL_ORDERS_DATA.map(
    (data) =>
      new Order({
        id: data.id,
        customerName: data.customerName,
        deliveryAddress: data.deliveryAddress,
        status: data.status,
        shippingMethod: data.shippingMethod,
        internalComment: data.internalComment,
        version: data.version,
        updatedAt: data.updatedAt,
      }),
  );
}
