import { Order } from '../entities/order.entity';

/**
 * Excepción de dominio puro: no importa nada de NestJS ni HTTP.
 * El controlador la captura y la traduce a un 409 Conflict.
 */
export class ConflictException extends Error {
  constructor(public readonly currentData: Order) {
    super('El pedido fue modificado por otro usuario');
    this.name = 'ConflictException';
  }
}
