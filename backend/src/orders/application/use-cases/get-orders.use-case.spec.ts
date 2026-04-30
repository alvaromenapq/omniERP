import { GetOrdersUseCase } from './get-orders.use-case';
import { IOrderRepository } from '../../domain/repositories/order.repository.interface';
import { Order } from '../../domain/entities/order.entity';

describe('GetOrdersUseCase', () => {
  let useCase: GetOrdersUseCase;
  let mockRepository: jest.Mocked<IOrderRepository>;

  beforeEach(() => {
    mockRepository = {
      findAll: jest.fn(),
      findById: jest.fn(),
      save: jest.fn(),
    };

    useCase = new GetOrdersUseCase(mockRepository);
  });

  describe('execute', () => {
    it('should return all orders', async () => {
      const orders = [
        new Order({
          id: '1',
          customerName: 'Customer 1',
          deliveryAddress: 'Address 1',
          status: 'pending',
          shippingMethod: 'standard',
          internalComment: 'Comment 1',
          version: 1,
          updatedAt: '2024-01-01T00:00:00Z',
        }),
        new Order({
          id: '2',
          customerName: 'Customer 2',
          deliveryAddress: 'Address 2',
          status: 'completed',
          shippingMethod: 'express',
          internalComment: 'Comment 2',
          version: 2,
          updatedAt: '2024-01-02T00:00:00Z',
        }),
      ];

      mockRepository.findAll.mockResolvedValue(orders);

      const result = await useCase.execute();

      expect(result).toEqual(orders);
      expect(result.length).toBe(2);
      expect(mockRepository.findAll).toHaveBeenCalledTimes(1);
    });

    it('should return empty array when no orders exist', async () => {
      mockRepository.findAll.mockResolvedValue([]);

      const result = await useCase.execute();

      expect(result).toEqual([]);
      expect(result.length).toBe(0);
    });

    it('should return orders with correct properties', async () => {
      const orders = [
        new Order({
          id: 'order-1',
          customerName: 'John',
          deliveryAddress: '123 Main',
          status: 'pending',
          shippingMethod: 'standard',
          internalComment: 'Test',
          version: 1,
          updatedAt: '2024-01-01T00:00:00Z',
        }),
      ];

      mockRepository.findAll.mockResolvedValue(orders);

      const result = await useCase.execute();

      expect(result[0].id).toBe('order-1');
      expect(result[0].customerName).toBe('John');
      expect(result[0].deliveryAddress).toBe('123 Main');
      expect(result[0].status).toBe('pending');
      expect(result[0].shippingMethod).toBe('standard');
    });

    it('should return multiple orders in sequence', async () => {
      const orders = Array.from({ length: 10 }, (_, i) =>
        new Order({
          id: `order-${i}`,
          customerName: `Customer ${i}`,
          deliveryAddress: `Address ${i}`,
          status: 'pending',
          shippingMethod: 'standard',
          internalComment: `Comment ${i}`,
          version: i,
          updatedAt: new Date().toISOString(),
        }),
      );

      mockRepository.findAll.mockResolvedValue(orders);

      const result = await useCase.execute();

      expect(result.length).toBe(10);
      expect(result).toEqual(orders);
    });
  });

  describe('error handling', () => {
    it('should propagate repository errors', async () => {
      const error = new Error('Repository error');
      mockRepository.findAll.mockRejectedValue(error);

      await expect(useCase.execute()).rejects.toThrow('Repository error');
    });

    it('should not catch repository errors', async () => {
      mockRepository.findAll.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(useCase.execute()).rejects.toThrow(
        'Database connection failed',
      );
    });
  });

  describe('async behavior', () => {
    it('should return a promise', () => {
      mockRepository.findAll.mockResolvedValue([]);

      const result = useCase.execute();

      expect(result instanceof Promise).toBe(true);
    });

    it('should handle async repository calls', async () => {
      const orders = [
        new Order({
          id: 'async-1',
          customerName: 'Async Customer',
          deliveryAddress: 'Async Address',
          status: 'pending',
          shippingMethod: 'standard',
          internalComment: 'Async',
          version: 1,
          updatedAt: new Date().toISOString(),
        }),
      ];

      mockRepository.findAll.mockImplementation(
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve(orders), 10);
          }),
      );

      const result = await useCase.execute();

      expect(result).toEqual(orders);
    });

    it('should only call repository once', async () => {
      mockRepository.findAll.mockResolvedValue([]);

      await useCase.execute();

      expect(mockRepository.findAll).toHaveBeenCalledTimes(1);
    });
  });

  describe('data integrity', () => {
    it('should return the exact orders from repository', async () => {
      const orders = [
        new Order({
          id: '1',
          customerName: 'Customer 1',
          deliveryAddress: 'Address 1',
          status: 'pending',
          shippingMethod: 'standard',
          internalComment: 'Comment 1',
          version: 1,
          updatedAt: '2024-01-01T00:00:00Z',
        }),
      ];

      mockRepository.findAll.mockResolvedValue(orders);

      const result = await useCase.execute();

      expect(result).toBe(orders);
    });

    it('should not modify returned orders', async () => {
      const originalOrders = [
        new Order({
          id: 'original-1',
          customerName: 'Original',
          deliveryAddress: 'Original Address',
          status: 'pending',
          shippingMethod: 'standard',
          internalComment: 'Original',
          version: 1,
          updatedAt: '2024-01-01T00:00:00Z',
        }),
      ];

      mockRepository.findAll.mockResolvedValue(originalOrders);

      const result = await useCase.execute();

      expect(result[0].customerName).toBe('Original');
      expect(result[0]).toBe(originalOrders[0]);
    });
  });
});
