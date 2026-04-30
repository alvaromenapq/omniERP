import { ConflictException as NestConflictException, NotFoundException } from '@nestjs/common';
import { ConflictException } from '../../orders/domain/exceptions/conflict.exception';
import { OrderNotFoundException } from '../../orders/domain/exceptions/order-not-found.exception';

export class DomainExceptionHandler {
  static handle(error: Error): never {
    if (error instanceof OrderNotFoundException) {
      throw new NotFoundException(error.message);
    }

    if (error instanceof ConflictException) {
      throw new NestConflictException({
        message: error.message,
        currentData: error.currentData,
      });
    }

    throw error;
  }
}
