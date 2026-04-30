import { InMemoryOrderRepository } from './in-memory-order.repository';
import { Order } from '../../domain/entities/order.entity';

describe('InMemoryOrderRepository', () => {
  let repository: InMemoryOrderRepository;

  beforeEach(() => {
    repository = new InMemoryOrderRepository();
  });

  describe('findAll', () => {
    it('should return all orders', async () => {
      const orders = await repository.findAll();
      expect(Array.isArray(orders)).toBe(true);
      expect(orders.length).toBeGreaterThan(0);
    });

    it('should return orders with correct structure', async () => {
      const orders = await repository.findAll();
      orders.forEach((order) => {
        expect(order).toHaveProperty('id');
        expect(order).toHaveProperty('customerName');
        expect(order).toHaveProperty('deliveryAddress');
        expect(order).toHaveProperty('status');
        expect(order).toHaveProperty('shippingMethod');
        expect(order).toHaveProperty('internalComment');
        expect(order).toHaveProperty('version');
        expect(order).toHaveProperty('updatedAt');
      });
    });

    it('should return a new array each time', async () => {
      const orders1 = await repository.findAll();
      const orders2 = await repository.findAll();

      expect(orders1).toEqual(orders2);
      expect(orders1).not.toBe(orders2);
    });
  });

  describe('findById', () => {
    it('should find an order by id', async () => {
      const allOrders = await repository.findAll();
      const firstOrder = allOrders[0];

      const found = await repository.findById(firstOrder.id);

      expect(found).toEqual(firstOrder);
      expect(found?.id).toBe(firstOrder.id);
    });

    it('should return null for non-existent id', async () => {
      const found = await repository.findById('non-existent-id');
      expect(found).toBeNull();
    });

    it('should handle various id formats', async () => {
      const testIds = ['', '123', 'order-abc', 'ORDER-123-XYZ'];

      for (const id of testIds) {
        const result = await repository.findById(id);
        // Either finds it or returns null, but doesn't throw
        expect(result === null || result instanceof Order).toBe(true);
      }
    });
  });

  describe('save', () => {
    it('should save a new order', async () => {
      const newOrder = new Order({
        id: 'new-order-123',
        customerName: 'Jane Doe',
        deliveryAddress: '456 Oak St',
        status: 'pending',
        shippingMethod: 'express',
        internalComment: 'New order',
        version: 1,
        updatedAt: '2024-01-01T00:00:00Z',
      });

      const saved = await repository.save(newOrder);

      expect(saved).toEqual(newOrder);
      expect(saved.id).toBe(newOrder.id);
    });

    it('should update an existing order', async () => {
      const allOrders = await repository.findAll();
      const orderToUpdate = allOrders[0];

      orderToUpdate.status = 'completed';
      orderToUpdate.version = 2;

      const updated = await repository.save(orderToUpdate);

      expect(updated.status).toBe('completed');
      expect(updated.version).toBe(2);

      const retrieved = await repository.findById(orderToUpdate.id);
      expect(retrieved?.status).toBe('completed');
      expect(retrieved?.version).toBe(2);
    });

    it('should return the saved order', async () => {
      const newOrder = new Order({
        id: 'test-order-' + Date.now(),
        customerName: 'Test User',
        deliveryAddress: '789 Pine St',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Test',
        version: 1,
        updatedAt: new Date().toISOString(),
      });

      const result = await repository.save(newOrder);

      expect(result).toBe(newOrder);
    });

    it('should persist changes', async () => {
      const newOrder = new Order({
        id: 'persist-test-' + Date.now(),
        customerName: 'Persist Test',
        deliveryAddress: '999 Elm St',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Persistence test',
        version: 1,
        updatedAt: new Date().toISOString(),
      });

      await repository.save(newOrder);

      const allOrders = await repository.findAll();
      const found = allOrders.find((o) => o.id === newOrder.id);

      expect(found).toBeDefined();
      expect(found?.id).toBe(newOrder.id);
    });
  });

  describe('integration scenarios', () => {
    it('should handle save and retrieve sequence', async () => {
      const order = new Order({
        id: 'integration-test-' + Date.now(),
        customerName: 'Integration Test',
        deliveryAddress: '100 Integration St',
        status: 'processing',
        shippingMethod: 'overnight',
        internalComment: 'Integration test order',
        version: 1,
        updatedAt: new Date().toISOString(),
      });

      await repository.save(order);
      const retrieved = await repository.findById(order.id);

      expect(retrieved).toEqual(order);
    });

    it('should maintain data isolation between orders', async () => {
      const order1 = new Order({
        id: 'isolation-1-' + Date.now(),
        customerName: 'Customer 1',
        deliveryAddress: 'Address 1',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Comment 1',
        version: 1,
        updatedAt: new Date().toISOString(),
      });

      const order2 = new Order({
        id: 'isolation-2-' + Date.now(),
        customerName: 'Customer 2',
        deliveryAddress: 'Address 2',
        status: 'completed',
        shippingMethod: 'express',
        internalComment: 'Comment 2',
        version: 2,
        updatedAt: new Date().toISOString(),
      });

      await repository.save(order1);
      await repository.save(order2);

      const retrieved1 = await repository.findById(order1.id);
      const retrieved2 = await repository.findById(order2.id);

      expect(retrieved1?.customerName).toBe('Customer 1');
      expect(retrieved2?.customerName).toBe('Customer 2');
    });
  });
});
