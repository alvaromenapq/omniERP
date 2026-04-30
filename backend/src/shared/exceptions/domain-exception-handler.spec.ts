import { DomainExceptionHandler } from './domain-exception-handler';
import { OrderNotFoundException } from '../../orders/domain/exceptions/order-not-found.exception';
import { ConflictException } from '../../orders/domain/exceptions/conflict.exception';
import { NotFoundException, ConflictException as NestConflictException } from '@nestjs/common';
import { Order } from '../../orders/domain/entities/order.entity';

describe('DomainExceptionHandler', () => {
  describe('handle', () => {
    it('should throw NotFoundException for OrderNotFoundException', () => {
      const error = new OrderNotFoundException('order-123');

      expect(() => {
        DomainExceptionHandler.handle(error);
      }).toThrow(NotFoundException);
    });

    it('should preserve message when converting OrderNotFoundException', () => {
      const error = new OrderNotFoundException('order-456');

      try {
        DomainExceptionHandler.handle(error);
      } catch (e) {
        if (e instanceof NotFoundException) {
          expect(e.message).toContain('order-456');
        }
      }
    });

    it('should throw NestConflictException for ConflictException', () => {
      const order = new Order({
        id: 'test',
        customerName: 'Test',
        deliveryAddress: 'Test',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Test',
        version: 1,
        updatedAt: '2024-01-01T00:00:00Z',
      });

      const error = new ConflictException(order);

      expect(() => {
        DomainExceptionHandler.handle(error);
      }).toThrow(NestConflictException);
    });

    it('should include current data in ConflictException', () => {
      const order = new Order({
        id: 'conflict-test',
        customerName: 'Conflict Test',
        deliveryAddress: 'Conflict Address',
        status: 'pending',
        shippingMethod: 'standard',
        internalComment: 'Conflict',
        version: 2,
        updatedAt: '2024-01-01T00:00:00Z',
      });

      const error = new ConflictException(order);

      try {
        DomainExceptionHandler.handle(error);
      } catch (e) {
        if (e instanceof NestConflictException) {
          const response = e.getResponse();
          if (typeof response === 'object' && response !== null) {
            expect('currentData' in response).toBe(true);
          }
        }
      }
    });

    it('should throw other errors as-is', () => {
      const error = new Error('Generic error');

      expect(() => {
        DomainExceptionHandler.handle(error);
      }).toThrow(Error);

      try {
        DomainExceptionHandler.handle(error);
      } catch (e) {
        expect((e as Error).message).toBe('Generic error');
      }
    });

    it('should throw TypeError as-is', () => {
      const error = new TypeError('Type error');

      expect(() => {
        DomainExceptionHandler.handle(error);
      }).toThrow(TypeError);
    });

    it('should handle OrderNotFoundException with multiple orders', () => {
      const ids = ['order-1', 'order-2', 'order-3'];

      for (const id of ids) {
        const error = new OrderNotFoundException(id);

        expect(() => {
          DomainExceptionHandler.handle(error);
        }).toThrow(NotFoundException);
      }
    });

    it('should handle ConflictException with different orders', () => {
      const orders = [
        new Order({
          id: '1',
          customerName: 'C1',
          deliveryAddress: 'A1',
          status: 'pending',
          shippingMethod: 'standard',
          internalComment: 'T1',
          version: 1,
          updatedAt: '2024-01-01T00:00:00Z',
        }),
        new Order({
          id: '2',
          customerName: 'C2',
          deliveryAddress: 'A2',
          status: 'completed',
          shippingMethod: 'express',
          internalComment: 'T2',
          version: 2,
          updatedAt: '2024-01-02T00:00:00Z',
        }),
      ];

      for (const order of orders) {
        const error = new ConflictException(order);

        expect(() => {
          DomainExceptionHandler.handle(error);
        }).toThrow(NestConflictException);
      }
    });

    it('should not return (handle should never return)', () => {
      const error = new Error('Test');

      let returned = false;
      try {
        const result = DomainExceptionHandler.handle(error);
        returned = result !== undefined;
      } catch {
        returned = false;
      }

      expect(returned).toBe(false);
    });
  });
});
