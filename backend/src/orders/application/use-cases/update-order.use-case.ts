import { Inject, Injectable } from '@nestjs/common';
import { IOrderRepository, ORDER_REPOSITORY } from '../../domain/repositories/order.repository.interface';
import { ConflictException } from '../../domain/exceptions/conflict.exception';
import { OrderNotFoundException } from '../../domain/exceptions/order-not-found.exception';
import { Order } from '../../domain/entities/order.entity';
import { UpdateOrderDto } from '../../../shared/dto';

@Injectable()
export class UpdateOrderUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orderRepository: IOrderRepository,
  ) {}

  async execute(orderId: string, updateOrderDto: UpdateOrderDto): Promise<Order> {
    const order = await this.orderRepository.findById(orderId);

    if (!order) {
      throw new OrderNotFoundException(orderId);
    }

    this.validateVersionMatch(order.version, updateOrderDto.version, order);
    this.applyOrderUpdates(order, updateOrderDto);

    return this.orderRepository.save(order);
  }

  private validateVersionMatch(currentVersion: number, requestedVersion: number, currentOrder: Order): void {
    if (currentVersion !== requestedVersion) {
      throw new ConflictException(currentOrder);
    }
  }

  private applyOrderUpdates(order: Order, updateOrderDto: UpdateOrderDto): void {
    order.customerName = updateOrderDto.customerName;
    order.deliveryAddress = updateOrderDto.deliveryAddress;
    order.status = updateOrderDto.status;
    order.shippingMethod = updateOrderDto.shippingMethod;
    order.internalComment = updateOrderDto.internalComment;
    order.version += 1;
    order.updatedAt = new Date().toISOString();
  }
}
