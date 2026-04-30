import { Controller, Get, Put, Param, Body, Res, HttpCode, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { GetOrdersUseCase } from '../../application/use-cases/get-orders.use-case';
import { GetOrderUseCase } from '../../application/use-cases/get-order.use-case';
import { UpdateOrderUseCase } from '../../application/use-cases/update-order.use-case';
import { UpdateOrderDto } from '../../../shared/dto';
import { DomainExceptionHandler } from '../../../shared/exceptions/domain-exception-handler';

@Controller('orders')
export class OrdersController {
  constructor(
    private readonly getOrdersUseCase: GetOrdersUseCase,
    private readonly getOrderUseCase: GetOrderUseCase,
    private readonly updateOrderUseCase: UpdateOrderUseCase,
  ) {}

  @Get()
  async findAll() {
    return this.getOrdersUseCase.execute();
  }

  @Get(':id')
  async findOne(
    @Param('id') orderId: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    try {
      const order = await this.getOrderUseCase.execute(orderId);
      response.setHeader('ETag', `"${order.version}"`);
      return order;
    } catch (error) {
      DomainExceptionHandler.handle(error as Error);
    }
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id') orderId: string,
    @Body() updateOrderDto: UpdateOrderDto,
  ) {
    try {
      return await this.updateOrderUseCase.execute(orderId, updateOrderDto);
    } catch (error) {
      DomainExceptionHandler.handle(error as Error);
    }
  }
}
