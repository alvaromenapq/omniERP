import { UpdateOrderUseCase } from './update-order.use-case';
import { IOrderRepository } from '../../domain/repositories/order.repository.interface';
import { ConflictException } from '../../domain/exceptions/conflict.exception';
import { OrderNotFoundException } from '../../domain/exceptions/order-not-found.exception';
import { Order } from '../../domain/entities/order.entity';
import { UpdateOrderDto } from '../../../shared/dto';

describe('UpdateOrderUseCase', () => {
  let useCase: UpdateOrderUseCase;
  let mockRepository: jest.Mocked<IOrderRepository>;

  beforeEach(() => {
    mockRepository = {
      findById: jest.fn(),
      findAll: jest.fn(),
      save: jest.fn(),
    };

    useCase = new UpdateOrderUseCase(mockRepository);
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('execute', () => {
    it('should update an order successfully', async () => {
      const orderId = 'order-123';
      const existingOrder = new Order({
        id: orderId,
        customerName: 'John Doe',
        deliveryAddress: '123 Main St',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Original comment',
        version: 1,
        updatedAt: '2024-01-01T00:00:00Z',
      });

      const updateDto: UpdateOrderDto = {
        customerName: 'Jane Doe',
        deliveryAddress: '456 Oak St',
        status: 'processing',
        shippingMethod: 'express',
        internalComment: 'Updated comment',
        version: 1,
      };

      mockRepository.findById.mockResolvedValue(existingOrder);
      mockRepository.save.mockResolvedValue(existingOrder);

      const result = await useCase.execute(orderId, updateDto);

      expect(result.customerName).toBe('Jane Doe');
      expect(result.deliveryAddress).toBe('456 Oak St');
      expect(result.status).toBe('processing');
      expect(result.shippingMethod).toBe('express');
      expect(result.internalComment).toBe('Updated comment');
      expect(result.version).toBe(2);
      expect(mockRepository.save).toHaveBeenCalled();
    });

    it('should increment version number', async () => {
      const order = new Order({
        id: 'order-1',
        customerName: 'Test',
        deliveryAddress: 'Test Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Test',
        version: 5,
        updatedAt: '2024-01-01T00:00:00Z',
      });

      const updateDto: UpdateOrderDto = {
        customerName: 'Test',
        deliveryAddress: 'Test Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Test',
        version: 5,
      };

      mockRepository.findById.mockResolvedValue(order);
      mockRepository.save.mockResolvedValue(order);

      await useCase.execute('order-1', updateDto);

      expect(order.version).toBe(6);
    });

    it('should update updatedAt timestamp', async () => {
      const order = new Order({
        id: 'order-1',
        customerName: 'Test',
        deliveryAddress: 'Test Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Test',
        version: 1,
        updatedAt: '2024-01-01T00:00:00Z',
      });

      const updateDto: UpdateOrderDto = {
        customerName: 'Test',
        deliveryAddress: 'Test Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Test',
        version: 1,
      };

      mockRepository.findById.mockResolvedValue(order);
      mockRepository.save.mockResolvedValue(order);

      const beforeUpdate = order.updatedAt;
      jest.setSystemTime(new Date('2024-02-01T12:00:00Z'));

      await useCase.execute('order-1', updateDto);

      expect(order.updatedAt).not.toBe(beforeUpdate);
    });

    it('should save the updated order to repository', async () => {
      const order = new Order({
        id: 'order-1',
        customerName: 'Original',
        deliveryAddress: 'Original Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Original',
        version: 1,
        updatedAt: '2024-01-01T00:00:00Z',
      });

      const updateDto: UpdateOrderDto = {
        customerName: 'Updated',
        deliveryAddress: 'Updated Address',
        status: 'completed',
        shippingMethod: 'express',
        internalComment: 'Updated',
        version: 1,
      };

      mockRepository.findById.mockResolvedValue(order);
      mockRepository.save.mockResolvedValue(order);

      await useCase.execute('order-1', updateDto);

      expect(mockRepository.save).toHaveBeenCalledWith(order);
      expect(mockRepository.save).toHaveBeenCalledTimes(1);
    });
  });

  describe('version conflict handling', () => {
    it('should throw ConflictException when version does not match', async () => {
      const order = new Order({
        id: 'order-1',
        customerName: 'Test',
        deliveryAddress: 'Test Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Test',
        version: 2,
        updatedAt: '2024-01-01T00:00:00Z',
      });

      const updateDto: UpdateOrderDto = {
        customerName: 'Test',
        deliveryAddress: 'Test Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Test',
        version: 1,
      };

      mockRepository.findById.mockResolvedValue(order);

      await expect(useCase.execute('order-1', updateDto)).rejects.toThrow(
        ConflictException,
      );

      expect(mockRepository.save).not.toHaveBeenCalled();
    });

    it('should not update order if version conflict exists', async () => {
      const order = new Order({
        id: 'order-1',
        customerName: 'Original',
        deliveryAddress: 'Original Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Original',
        version: 3,
        updatedAt: '2024-01-01T00:00:00Z',
      });

      const updateDto: UpdateOrderDto = {
        customerName: 'Updated',
        deliveryAddress: 'Updated Address',
        status: 'completed',
        shippingMethod: 'express',
        internalComment: 'Updated',
        version: 2,
      };

      mockRepository.findById.mockResolvedValue(order);

      try {
        await useCase.execute('order-1', updateDto);
      } catch {
        // Expected to throw
      }

      expect(order.customerName).toBe('Original');
      expect(order.deliveryAddress).toBe('Original Address');
      expect(order.status).toBe('pending');
    });
  });

  describe('order not found handling', () => {
    it('should throw OrderNotFoundException when order does not exist', async () => {
      const updateDto: UpdateOrderDto = {
        customerName: 'Test',
        deliveryAddress: 'Test Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Test',
        version: 1,
      };

      mockRepository.findById.mockResolvedValue(null);

      await expect(useCase.execute('non-existent', updateDto)).rejects.toThrow(
        OrderNotFoundException,
      );

      expect(mockRepository.save).not.toHaveBeenCalled();
    });

    it('should check repository before updating', async () => {
      const updateDto: UpdateOrderDto = {
        customerName: 'Test',
        deliveryAddress: 'Test Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Test',
        version: 1,
      };

      mockRepository.findById.mockResolvedValue(null);

      try {
        await useCase.execute('non-existent', updateDto);
      } catch {
        // Expected to throw
      }

      expect(mockRepository.findById).toHaveBeenCalledWith('non-existent');
    });
  });

  describe('dto properties', () => {
    it('should apply all dto properties to order', async () => {
      const order = new Order({
        id: 'order-1',
        customerName: 'Old Customer',
        deliveryAddress: 'Old Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Old Comment',
        version: 1,
        updatedAt: '2024-01-01T00:00:00Z',
      });

      const updateDto: UpdateOrderDto = {
        customerName: 'New Customer',
        deliveryAddress: 'New Address',
        status: 'shipped',
        shippingMethod: 'overnight',
        internalComment: 'New Comment',
        version: 1,
      };

      mockRepository.findById.mockResolvedValue(order);
      mockRepository.save.mockResolvedValue(order);

      await useCase.execute('order-1', updateDto);

      expect(order.customerName).toBe('New Customer');
      expect(order.deliveryAddress).toBe('New Address');
      expect(order.status).toBe('shipped');
      expect(order.shippingMethod).toBe('overnight');
      expect(order.internalComment).toBe('New Comment');
    });

    it('should handle empty string values in dto', async () => {
      const order = new Order({
        id: 'order-1',
        customerName: 'Test',
        deliveryAddress: 'Test Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Has comment',
        version: 1,
        updatedAt: '2024-01-01T00:00:00Z',
      });

      const updateDto: UpdateOrderDto = {
        customerName: 'Test',
        deliveryAddress: 'Test Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: '',
        version: 1,
      };

      mockRepository.findById.mockResolvedValue(order);
      mockRepository.save.mockResolvedValue(order);

      await useCase.execute('order-1', updateDto);

      expect(order.internalComment).toBe('');
    });
  });

  describe('error propagation', () => {
    it('should propagate repository save errors', async () => {
      const order = new Order({
        id: 'order-1',
        customerName: 'Test',
        deliveryAddress: 'Test Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Test',
        version: 1,
        updatedAt: '2024-01-01T00:00:00Z',
      });

      const updateDto: UpdateOrderDto = {
        customerName: 'Test',
        deliveryAddress: 'Test Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Test',
        version: 1,
      };

      mockRepository.findById.mockResolvedValue(order);
      mockRepository.save.mockRejectedValue(new Error('Save failed'));

      await expect(useCase.execute('order-1', updateDto)).rejects.toThrow(
        'Save failed',
      );
    });
  });
});
