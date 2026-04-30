import { Module } from '@nestjs/common';
import { OrdersController } from './infrastructure/controllers/orders.controller';
import { GetOrdersUseCase } from './application/use-cases/get-orders.use-case';
import { GetOrderUseCase } from './application/use-cases/get-order.use-case';
import { UpdateOrderUseCase } from './application/use-cases/update-order.use-case';
import { InMemoryOrderRepository } from './infrastructure/persistence/in-memory-order.repository';
import { ORDER_REPOSITORY } from './domain/repositories/order.repository.interface';

@Module({
  controllers: [OrdersController],
  providers: [
    GetOrdersUseCase,
    GetOrderUseCase,
    UpdateOrderUseCase,
    {
      provide: ORDER_REPOSITORY,
      useClass: InMemoryOrderRepository,
    },
  ],
})
export class OrdersModule {}
