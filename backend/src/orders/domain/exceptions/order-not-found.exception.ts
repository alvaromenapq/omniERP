/**
 * Excepción de dominio puro: el controlador la traduce a un 404 Not Found.
 */
export class OrderNotFoundException extends Error {
  constructor(id: string) {
    super(`El pedido con id '${id}' no existe`);
    this.name = 'OrderNotFoundException';
  }
}
