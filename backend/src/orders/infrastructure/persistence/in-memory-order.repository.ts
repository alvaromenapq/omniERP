import { Injectable } from '@nestjs/common';
import { IOrderRepository } from '../../domain/repositories/order.repository.interface';
import { Order } from '../../domain/entities/order.entity';
import { createInitialOrders } from './initial-orders.data';

@Injectable()
export class InMemoryOrderRepository implements IOrderRepository {
  private readonly orders = new Map<string, Order>();

  constructor() {
    this.initializeWithData();
  }

  private initializeWithData(): void {
    createInitialOrders().forEach((order) => this.orders.set(order.id, order));
  }

  async findAll(): Promise<Order[]> {
    return Array.from(this.orders.values());
  }

  async findById(orderId: string): Promise<Order | null> {
    return this.orders.get(orderId) ?? null;
  }

  async save(order: Order): Promise<Order> {
    this.orders.set(order.id, order);
    return order;
  }
}
