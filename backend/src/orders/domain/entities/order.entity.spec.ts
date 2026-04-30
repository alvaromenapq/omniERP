import { Order, OrderProperties } from './order.entity';

describe('Order Entity', () => {
  const createOrderProperties = (): OrderProperties => ({
    id: 'order-123',
    customerName: 'John Doe',
    deliveryAddress: '123 Main St',
    status: 'pending',
    shippingMethod: 'standard',
    internalComment: 'Rush order',
    version: 1,
    updatedAt: '2024-01-01T00:00:00Z',
  });

  describe('constructor', () => {
    it('should create an order with all properties', () => {
      const properties = createOrderProperties();
      const order = new Order(properties);

      expect(order.id).toBe(properties.id);
      expect(order.customerName).toBe(properties.customerName);
      expect(order.deliveryAddress).toBe(properties.deliveryAddress);
      expect(order.status).toBe(properties.status);
      expect(order.shippingMethod).toBe(properties.shippingMethod);
      expect(order.internalComment).toBe(properties.internalComment);
      expect(order.version).toBe(properties.version);
      expect(order.updatedAt).toBe(properties.updatedAt);
    });

    it('should handle different order statuses', () => {
      const statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

      statuses.forEach((status) => {
        const properties = createOrderProperties();
        properties.status = status;
        const order = new Order(properties);

        expect(order.status).toBe(status);
      });
    });

    it('should handle different shipping methods', () => {
      const methods = ['standard', 'express', 'overnight', 'pickup'];

      methods.forEach((method) => {
        const properties = createOrderProperties();
        properties.shippingMethod = method;
        const order = new Order(properties);

        expect(order.shippingMethod).toBe(method);
      });
    });
  });

  describe('properties', () => {
    it('should implement OrderProperties interface', () => {
      const properties = createOrderProperties();
      const order = new Order(properties);

      const asProperties: OrderProperties = order;
      expect(asProperties.id).toBeDefined();
      expect(asProperties.customerName).toBeDefined();
      expect(asProperties.deliveryAddress).toBeDefined();
      expect(asProperties.status).toBeDefined();
      expect(asProperties.shippingMethod).toBeDefined();
      expect(asProperties.internalComment).toBeDefined();
      expect(asProperties.version).toBeDefined();
      expect(asProperties.updatedAt).toBeDefined();
    });

    it('should allow property mutation', () => {
      const order = new Order(createOrderProperties());

      order.status = 'completed';
      expect(order.status).toBe('completed');

      order.version = 2;
      expect(order.version).toBe(2);

      order.internalComment = 'Updated comment';
      expect(order.internalComment).toBe('Updated comment');
    });
  });

  describe('edge cases', () => {
    it('should handle empty strings', () => {
      const properties = createOrderProperties();
      properties.internalComment = '';
      const order = new Order(properties);

      expect(order.internalComment).toBe('');
    });

    it('should handle zero version', () => {
      const properties = createOrderProperties();
      properties.version = 0;
      const order = new Order(properties);

      expect(order.version).toBe(0);
    });

    it('should handle long strings', () => {
      const properties = createOrderProperties();
      const longAddress = 'A'.repeat(1000);
      properties.deliveryAddress = longAddress;
      const order = new Order(properties);

      expect(order.deliveryAddress).toBe(longAddress);
    });
  });
});
